import prisma from '@/adapters/prisma/index';
import { upsertRows } from '@/shared/upsertRows';
import { fetchCbcItem } from '@/adapters/cbc';
import { parseMonthlyFiveMajorBankRate } from '@/domains/monthlyFiveMajorBankRate/parser';
import type { MonthlyFiveMajorBankRatePoint } from '@/domains/monthlyFiveMajorBankRate/types';
import { latestDate, monthStart, recordIngestionRun, type RunStatus } from '@/shared/ingestionRun';

const ITEM_CODE = 'EG2BM01en';
export const EXPORT_DATASET = 'v_monthly_five_major_bank_rates'; // = export view 名（詞彙表：鍵跟著 view 改名）

export interface IngestMonthlyFiveMajorBankRateResult {
  success: boolean;
  totalPoints: number;
  fetched: number;
  skipped: number;
  error?: string;
}

const recordRun = (status: RunStatus, points: MonthlyFiveMajorBankRatePoint[]) =>
  recordIngestionRun({ dataset: EXPORT_DATASET, status, dataDate: latestDate(points.map((p) => monthStart(p.year, p.month))), rowCount: points.length });

// 跟 govBondYield10y 同一套寫法：單次請求就拿到 1987-M1 至今整段月資料，整批寫入；force 時刪除重建，
// 不 force 時同鍵覆寫（shared/upsertRows.ts）。476 列。
export const ingestMonthlyFiveMajorBankRate = async (force = false): Promise<IngestMonthlyFiveMajorBankRateResult> => {
  let raw;
  try {
    raw = await fetchCbcItem(ITEM_CODE);
  } catch (error) {
    await recordRun('failed', []);
    return { success: false, totalPoints: 0, fetched: 0, skipped: 0, error: error instanceof Error ? error.message : String(error) };
  }

  let points;
  try {
    points = parseMonthlyFiveMajorBankRate(raw);
  } catch (error) {
    await recordRun('failed', []);
    return { success: false, totalPoints: 0, fetched: 0, skipped: 0, error: error instanceof Error ? error.message : String(error) };
  }

  const data = points.map((p) => ({
    year: p.year,
    month: p.month,
    depositRate1m: p.depositRate1m,
    depositRate1y: p.depositRate1y,
    baseLendingRate: p.baseLendingRate,
  }));

  let fetched: number;
  let skipped: number;
  if (force) {
    await prisma.$transaction(
      [prisma.monthlyFiveMajorBankRate.deleteMany({}), prisma.monthlyFiveMajorBankRate.createMany({ data })],
      { timeout: 30000 }
    );
    fetched = points.length;
    skipped = 0;
  } else {
    const { inserted, updated } = await upsertRows('MonthlyFiveMajorBankRate', ['year', 'month'], data);
    fetched = inserted + updated;
    skipped = points.length - fetched;
  }

  await recordRun('success', points);
  return { success: true, totalPoints: points.length, fetched, skipped };
};
