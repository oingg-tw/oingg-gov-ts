import prisma from '@/adapters/prisma/index';
import { fetchEcbSeriesCsv } from '@/adapters/ecb/client';
import {
  DEPOSIT_FACILITY_SERIES,
  MAIN_REFINANCING_FIXED_SERIES,
  MAIN_REFINANCING_MIN_BID_SERIES,
  MARGINAL_LENDING_SERIES,
  parseEcbPolicyRate,
} from '@/domains/ecbPolicyRate/parser';
import type { EcbPolicyRatePoint } from '@/domains/ecbPolicyRate/types';
import { latestDate, recordIngestionRun, type RunStatus } from '@/shared/ingestionRun';

export const EXPORT_DATASET = 'v_ecb_policy_rates'; // = export view 名（詞彙表：鍵跟著 view 改名）

export interface IngestEcbPolicyRateResult {
  success: boolean;
  totalPoints: number;
  error?: string;
}

const recordRun = (status: RunStatus, points: EcbPolicyRatePoint[], sourceLastModified: Date | null) =>
  recordIngestionRun({ dataset: EXPORT_DATASET, status, dataDate: latestDate(points.map((p) => p.effectiveDate)), rowCount: points.length, sourceLastModified });

// 整批刪除重建，沒有 force 開關——理由跟 usPolicyRate 一樣：事件序列是四支序列整體 diff 出來的結果，
// 不是逐筆累加。約 70 筆。
export const ingestEcbPolicyRate = async (): Promise<IngestEcbPolicyRateResult> => {
  let csvs: [string, string, string, string];
  let sourceLastModified: Date | null = null;
  try {
    // 四支循序抓，不平行——一天只跑一次，沒有理由同時打四個請求到同一個公務機關端點。
    const deposit = await fetchEcbSeriesCsv(DEPOSIT_FACILITY_SERIES);
    const marginal = await fetchEcbSeriesCsv(MARGINAL_LENDING_SERIES);
    const mainFixed = await fetchEcbSeriesCsv(MAIN_REFINANCING_FIXED_SERIES);
    const mainMinBid = await fetchEcbSeriesCsv(MAIN_REFINANCING_MIN_BID_SERIES);
    csvs = [deposit.content, marginal.content, mainFixed.content, mainMinBid.content];
    sourceLastModified = [deposit.lastModified, marginal.lastModified, mainFixed.lastModified, mainMinBid.lastModified].reduce<Date | null>(
      (acc, d) => (d && (!acc || d > acc) ? d : acc),
      null
    );
  } catch (error) {
    await recordRun('failed', [], null);
    return { success: false, totalPoints: 0, error: error instanceof Error ? error.message : String(error) };
  }

  let points: EcbPolicyRatePoint[];
  try {
    points = parseEcbPolicyRate(csvs[0], csvs[1], csvs[2], csvs[3]);
  } catch (error) {
    await recordRun('failed', [], sourceLastModified);
    return { success: false, totalPoints: 0, error: error instanceof Error ? error.message : String(error) };
  }

  await prisma.$transaction(
    async (tx) => {
      // 只換來源還有的那一段：來源哪天縮短可查年限，更早的歷史要留著
      await tx.ecbPolicyRate.deleteMany({ where: { effectiveDate: { gte: points[0]!.effectiveDate } } });
      for (let offset = 0; offset < points.length; offset += 500) {
        await tx.ecbPolicyRate.createMany({ data: points.slice(offset, offset + 500) });
      }
    },
    { timeout: 30000 }
  );

  await recordRun('success', points, sourceLastModified);
  return { success: true, totalPoints: points.length };
};
