import prisma from '@/adapters/prisma/index';
import { upsertRows } from '@/shared/upsertRows';
import { fetchBusinessCycleIndicatorCsv } from '@/adapters/ndc/client';
import { parseMonthlyBusinessCycleIndicator } from '@/domains/monthlyBusinessCycleIndicator/parser';
import type { MonthlyBusinessCycleIndicatorPoint } from '@/domains/monthlyBusinessCycleIndicator/types';
import { latestDate, monthStart, recordIngestionRun, type RunStatus } from '@/shared/ingestionRun';

export const EXPORT_DATASET = 'v_monthly_business_cycle_indicators'; // = export view 名（詞彙表：鍵跟著 view 改名）

export interface IngestMonthlyBusinessCycleIndicatorResult {
  success: boolean;
  totalPoints: number;
  fetched: number;
  skipped: number;
  error?: string;
}

const recordRun = (status: RunStatus, points: MonthlyBusinessCycleIndicatorPoint[]) =>
  recordIngestionRun({ dataset: EXPORT_DATASET, status, dataDate: latestDate(points.map((p) => monthStart(p.year, p.month))), rowCount: points.length });

// 不 force 時同鍵覆寫（shared/upsertRows.ts）：國發會每個月重算整段指標，舊月份的值會變。force 時整表刪除重建。
// 每次 ingest 約 540 筆（一個月一列，沒有 category 維度）。
export const ingestMonthlyBusinessCycleIndicator = async (force = false): Promise<IngestMonthlyBusinessCycleIndicatorResult> => {
  let csv: string;
  try {
    csv = await fetchBusinessCycleIndicatorCsv();
  } catch (error) {
    await recordRun('failed', []);
    return { success: false, totalPoints: 0, fetched: 0, skipped: 0, error: error instanceof Error ? error.message : String(error) };
  }

  let points: MonthlyBusinessCycleIndicatorPoint[];
  try {
    points = parseMonthlyBusinessCycleIndicator(csv);
  } catch (error) {
    await recordRun('failed', []);
    return { success: false, totalPoints: 0, fetched: 0, skipped: 0, error: error instanceof Error ? error.message : String(error) };
  }

  const data = points.map((p) => ({
    year: p.year,
    month: p.month,
    leadingIndexComposite: p.leadingIndexComposite,
    leadingIndexDetrended: p.leadingIndexDetrended,
    coincidentIndexComposite: p.coincidentIndexComposite,
    coincidentIndexDetrended: p.coincidentIndexDetrended,
    laggingIndexComposite: p.laggingIndexComposite,
    laggingIndexDetrended: p.laggingIndexDetrended,
    signalScore: p.signalScore,
    signalLight: p.signalLight,
  }));

  let fetched: number;
  let skipped: number;
  if (force) {
    await prisma.$transaction([prisma.monthlyBusinessCycleIndicator.deleteMany({}), prisma.monthlyBusinessCycleIndicator.createMany({ data })], { timeout: 30000 });
    fetched = points.length;
    skipped = 0;
  } else {
    const { inserted, updated } = await upsertRows('MonthlyBusinessCycleIndicator', ['year', 'month'], data);
    fetched = inserted + updated;
    skipped = points.length - fetched;
  }

  await recordRun('success', points);
  return { success: true, totalPoints: points.length, fetched, skipped };
};
