import prisma from '@/adapters/prisma/index';
import { fetchOpenMarketPages } from '@/adapters/fed/client';
import { parseUsPolicyRate } from '@/domains/usPolicyRate/parser';
import type { UsPolicyRatePoint } from '@/domains/usPolicyRate/types';
import { latestDate, recordIngestionRun, type RunStatus } from '@/shared/ingestionRun';

export const EXPORT_DATASET = 'v_us_policy_rates'; // = export view 名（詞彙表：鍵跟著 view 改名）

export interface IngestUsPolicyRateResult {
  success: boolean;
  totalPoints: number;
  error?: string;
}

const recordRun = (status: RunStatus, points: UsPolicyRatePoint[], sourceLastModified: Date | null) =>
  recordIngestionRun({ dataset: EXPORT_DATASET, status, dataDate: latestDate(points.map((p) => p.effectiveDate)), rowCount: points.length, sourceLastModified });

// 沒有 force 開關，每次重建聯準會頁面涵蓋的範圍（1990-07-13 起，約 110 筆）：刪掉這段再寫，聯準會改了歷史也會跟上。
// 1990-07-13 以前的 76 筆（1982-09-27 起）是 FRED 時期從 DFEDTAR 存的，聯準會網站沒有這段，所以留著不動；
// 那段在 FRED 是停更的歷史，原始回應在銅層（fred.stlouisfed.org/graph/fredgraph.csv/2026-11-12/），要重建時從那裡拿。
export const ingestUsPolicyRate = async (): Promise<IngestUsPolicyRateResult> => {
  let points: UsPolicyRatePoint[];
  let sourceLastModified: Date | null = null;
  try {
    const [current, archive] = await fetchOpenMarketPages();
    // 兩頁裡較新的 Last-Modified，代表「聯準會這份資料最後一次更新是什麼時候」。
    sourceLastModified = [current!.lastModified, archive!.lastModified].reduce<Date | null>((acc, d) => (d && (!acc || d > acc) ? d : acc), null);
    points = parseUsPolicyRate([
      { html: current!.html, label: 'openmarket' },
      { html: archive!.html, label: 'openmarket_archive' },
    ]);
  } catch (error) {
    await recordRun('failed', [], sourceLastModified);
    return { success: false, totalPoints: 0, error: error instanceof Error ? error.message : String(error) };
  }

  await prisma.$transaction(
    async (tx) => {
      await tx.usPolicyRate.deleteMany({ where: { effectiveDate: { gte: points[0]!.effectiveDate } } });
      await tx.usPolicyRate.createMany({ data: points });
    },
    { timeout: 30000 }
  );

  await recordRun('success', points, sourceLastModified);
  return { success: true, totalPoints: points.length };
};
