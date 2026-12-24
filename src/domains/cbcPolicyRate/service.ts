import prisma from '@/adapters/prisma/index';
import { upsertRows } from '@/shared/upsertRows';
import { fetchCbcItem } from '@/adapters/cbc';
import { fetchPolicyRatePage } from '@/adapters/cbc/policyRatePage';
import { addNewerFromPage, parseCbcPolicyRate, parseCbcPolicyRatePage } from '@/domains/cbcPolicyRate/parser';
import type { CbcPolicyRatePoint } from '@/domains/cbcPolicyRate/types';
import { latestDate, recordIngestionRun, type RunStatus } from '@/shared/ingestionRun';

const ITEM_CODE = 'EG28D01en';
export const EXPORT_DATASET = 'v_cbc_policy_rates'; // = export view 名（詞彙表：鍵跟著 view 改名）

export interface IngestCbcPolicyRateResult {
  success: boolean;
  totalPoints: number;
  fetched: number;
  skipped: number;
  error?: string;
}

// dataDate 取最新的生效日：這個序列新到哪裡，看的是最近一次利率調整，不是今天。
const recordRun = (status: RunStatus, points: CbcPolicyRatePoint[]) =>
  recordIngestionRun({ dataset: EXPORT_DATASET, status, dataDate: latestDate(points.map((p) => p.effectiveDate)), rowCount: points.length });

// 單次請求回傳 1989-04-01 至今全部調整事件，網頁補上它還沒更新到的最近幾次，整批寫入，寫法同 govBondYield10y。
export const ingestCbcPolicyRate = async (force = false): Promise<IngestCbcPolicyRateResult> => {
  let raw, page;
  try {
    raw = await fetchCbcItem(ITEM_CODE);
    page = await fetchPolicyRatePage();
  } catch (error) {
    await recordRun('failed', []);
    return { success: false, totalPoints: 0, fetched: 0, skipped: 0, error: error instanceof Error ? error.message : String(error) };
  }

  let points;
  try {
    points = addNewerFromPage(parseCbcPolicyRate(raw), parseCbcPolicyRatePage(page));
  } catch (error) {
    await recordRun('failed', []);
    return { success: false, totalPoints: 0, fetched: 0, skipped: 0, error: error instanceof Error ? error.message : String(error) };
  }

  let fetched: number;
  let skipped: number;
  if (force) {
    await prisma.$transaction([prisma.cbcPolicyRate.deleteMany({}), prisma.cbcPolicyRate.createMany({ data: points })], { timeout: 30000 });
    fetched = points.length;
    skipped = 0;
  } else {
    const { inserted, updated } = await upsertRows('CbcPolicyRate', ['effectiveDate'], points);
    fetched = inserted + updated;
    skipped = points.length - fetched;
  }

  await recordRun('success', points);
  return { success: true, totalPoints: points.length, fetched, skipped };
};
