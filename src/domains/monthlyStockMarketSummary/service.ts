import prisma from '@/adapters/prisma/index';
import { upsertRows } from '@/shared/upsertRows';
import { fetchCbcItem } from '@/adapters/cbc';
import { parseMonthlyStockMarketSummary } from '@/domains/monthlyStockMarketSummary/parser';
import type { MonthlyStockMarketSummaryPoint } from '@/domains/monthlyStockMarketSummary/types';
import { latestDate, monthStart, recordIngestionRun, type RunStatus } from '@/shared/ingestionRun';

const ITEM_CODE = 'EG27M01en';
export const EXPORT_DATASET = 'v_monthly_stock_market_summaries'; // = export view 名（詞彙表：鍵跟著 view 改名）

export interface IngestMonthlyStockMarketSummaryResult {
  success: boolean;
  totalPoints: number;
  fetched: number;
  skipped: number;
  error?: string;
}

const recordRun = (status: RunStatus, points: MonthlyStockMarketSummaryPoint[]) =>
  recordIngestionRun({ dataset: EXPORT_DATASET, status, dataDate: latestDate(points.map((p) => monthStart(p.year, p.month))), rowCount: points.length });

// 單次請求回傳 1987-M5 至今整段月資料（471 筆），整批寫入，寫法同 govBondYield10y。這些是月底/月內
// 的統計事實，CBC 不太會事後修正；不帶 force 時同鍵覆寫（shared/upsertRows.ts），真的修了也會進來。
export const ingestMonthlyStockMarketSummary = async (force = false): Promise<IngestMonthlyStockMarketSummaryResult> => {
  let raw;
  try {
    raw = await fetchCbcItem(ITEM_CODE);
  } catch (error) {
    await recordRun('failed', []);
    return { success: false, totalPoints: 0, fetched: 0, skipped: 0, error: error instanceof Error ? error.message : String(error) };
  }

  let points;
  try {
    points = parseMonthlyStockMarketSummary(raw);
  } catch (error) {
    await recordRun('failed', []);
    return { success: false, totalPoints: 0, fetched: 0, skipped: 0, error: error instanceof Error ? error.message : String(error) };
  }

  let fetched: number;
  let skipped: number;
  if (force) {
    await prisma.$transaction([prisma.monthlyStockMarketSummary.deleteMany({}), prisma.monthlyStockMarketSummary.createMany({ data: points })], { timeout: 30000 });
    fetched = points.length;
    skipped = 0;
  } else {
    const { inserted, updated } = await upsertRows('MonthlyStockMarketSummary', ['year', 'month'], points);
    fetched = inserted + updated;
    skipped = points.length - fetched;
  }

  await recordRun('success', points);
  return { success: true, totalPoints: points.length, fetched, skipped };
};
