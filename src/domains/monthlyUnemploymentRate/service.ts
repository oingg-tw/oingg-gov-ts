import prisma from '@/adapters/prisma/index';
import { upsertRows } from '@/shared/upsertRows';
import { fetchDgbasXml } from '@/adapters/dgbas/client';
import { parseMonthlyUnemploymentRate } from '@/domains/monthlyUnemploymentRate/parser';
import type { MonthlyUnemploymentRatePoint } from '@/domains/monthlyUnemploymentRate/types';
import { latestDate, monthStart, recordIngestionRun, type RunStatus } from '@/shared/ingestionRun';

const UNEMPLOYMENT_XML_URL = 'https://ws.dgbas.gov.tw/001/Upload/461/relfile/11525/230038/mp0101a07.xml';
export const EXPORT_DATASET = 'v_monthly_unemployment_rates'; // = export view 名（詞彙表：鍵跟著 view 改名）

export interface IngestMonthlyUnemploymentRateResult {
  success: boolean;
  totalPoints: number;
  fetched: number;
  skipped: number;
  error?: string;
}

const recordRun = (status: RunStatus, points: MonthlyUnemploymentRatePoint[]) =>
  recordIngestionRun({ dataset: EXPORT_DATASET, status, dataDate: latestDate(points.map((p) => monthStart(p.year, p.month))), rowCount: points.length });

// 這個 domain 有 21 個類別 x ~580 個月 ≈ 12,000+ 筆，逐筆 findUnique+upsert（govBondYield10y/
// monthlyCpi 的寫法）在這個量級下會太慢——理由跟 quarterlyGdp/service.ts 一樣，改用整批寫入。不 force 時
// 同鍵覆寫（shared/upsertRows.ts）。
export const ingestMonthlyUnemploymentRate = async (force = false): Promise<IngestMonthlyUnemploymentRateResult> => {
  let xml: string;
  try {
    xml = await fetchDgbasXml(UNEMPLOYMENT_XML_URL);
  } catch (error) {
    await recordRun('failed', []);
    return { success: false, totalPoints: 0, fetched: 0, skipped: 0, error: error instanceof Error ? error.message : String(error) };
  }

  let points: MonthlyUnemploymentRatePoint[];
  try {
    points = parseMonthlyUnemploymentRate(xml);
  } catch (error) {
    await recordRun('failed', []);
    return { success: false, totalPoints: 0, fetched: 0, skipped: 0, error: error instanceof Error ? error.message : String(error) };
  }

  const data = points.map((p) => ({ year: p.year, month: p.month, category: p.category, ratePercent: p.ratePercent }));

  let fetched: number;
  let skipped: number;
  if (force) {
    await prisma.$transaction([prisma.monthlyUnemploymentRate.deleteMany({}), prisma.monthlyUnemploymentRate.createMany({ data })], { timeout: 30000 });
    fetched = points.length;
    skipped = 0;
  } else {
    const { inserted, updated } = await upsertRows('MonthlyUnemploymentRate', ['year', 'month', 'category'], data);
    fetched = inserted + updated;
    skipped = points.length - fetched;
  }

  await recordRun('success', points);
  return { success: true, totalPoints: points.length, fetched, skipped };
};
