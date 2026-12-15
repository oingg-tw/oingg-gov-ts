import prisma from '@/adapters/prisma/index';
import { upsertRows } from '@/shared/upsertRows';
import { fetchCbcItem } from '@/adapters/cbc';
import { parseMonthlyMoneyMarketRates } from '@/domains/monthlyMoneyMarketRate/parser';
import type { MonthlyMoneyMarketRatePoint } from '@/domains/monthlyMoneyMarketRate/types';
import { latestDate, monthStart, recordIngestionRun, type RunStatus } from '@/shared/ingestionRun';

const ITEM_CODE = 'EG41M01en';
export const EXPORT_DATASET = 'v_monthly_money_market_rates'; // = export view 名（詞彙表：鍵跟著 view 改名）

export interface IngestMonthlyMoneyMarketRateResult {
  success: boolean;
  totalPoints: number;
  fetched: number;
  skipped: number;
  error?: string;
}

const recordRun = (status: RunStatus, points: MonthlyMoneyMarketRatePoint[]) =>
  recordIngestionRun({ dataset: EXPORT_DATASET, status, dataDate: latestDate(points.map((p) => monthStart(p.year, p.month))), rowCount: points.length });

// 單次請求回傳 1987-M5 至今整段月資料（約 7 千列），整批寫入，寫法同 govBondYield10y。不帶 force 時同鍵覆寫
// （shared/upsertRows.ts），央行回頭修正的月份每天自動進來；force 時整批刪除重建。
export const ingestMonthlyMoneyMarketRate = async (force = false): Promise<IngestMonthlyMoneyMarketRateResult> => {
  let raw;
  try {
    raw = await fetchCbcItem(ITEM_CODE);
  } catch (error) {
    await recordRun('failed', []);
    return { success: false, totalPoints: 0, fetched: 0, skipped: 0, error: error instanceof Error ? error.message : String(error) };
  }

  let points;
  try {
    points = parseMonthlyMoneyMarketRates(raw);
  } catch (error) {
    await recordRun('failed', []);
    return { success: false, totalPoints: 0, fetched: 0, skipped: 0, error: error instanceof Error ? error.message : String(error) };
  }

  let fetched: number;
  let skipped: number;
  if (force) {
    await prisma.$transaction([prisma.monthlyMoneyMarketRate.deleteMany({}), prisma.monthlyMoneyMarketRate.createMany({ data: points })], { timeout: 30000 });
    fetched = points.length;
    skipped = 0;
  } else {
    const { inserted, updated } = await upsertRows('MonthlyMoneyMarketRate', ['year', 'month', 'category'], points);
    fetched = inserted + updated;
    skipped = points.length - fetched;
  }

  await recordRun('success', points);
  return { success: true, totalPoints: points.length, fetched, skipped };
};
