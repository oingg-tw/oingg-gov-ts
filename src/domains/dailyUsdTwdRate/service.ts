import prisma from '@/adapters/prisma/index';
import { upsertRows } from '@/shared/upsertRows';
import { fetchCbcItem } from '@/adapters/cbc';
import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { addNewerClosings, parseDailyUsdTwdRate, parseUsdTwdClosingFile } from '@/domains/dailyUsdTwdRate/parser';
import type { DailyUsdTwdRatePoint } from '@/domains/dailyUsdTwdRate/types';
import { latestDate, recordIngestionRun, type RunStatus } from '@/shared/ingestionRun';

const ITEM_CODE = 'EG51D01en';
// 銀行間收盤匯率（data.gov.tw 7232），平臺登記的下載網址，每個交易日約 17 點更新；統計資料庫要等隔月底，用它補最近的日子。
const CLOSING_FILE_URL = 'https://www.cbc.gov.tw/public/data/OpenData/外匯局/FTDOpenData015.csv';
export const EXPORT_DATASET = 'v_daily_usd_twd_rates'; // = export view 名（詞彙表：鍵跟著 view 改名）

export interface IngestDailyUsdTwdRateResult {
  success: boolean;
  totalPoints: number;
  fetched: number;
  skipped: number;
  error?: string;
}

// dataDate 取最新的交易日，平常是前一個交易日（每日收盤匯率檔補到的）。
const recordRun = (status: RunStatus, points: DailyUsdTwdRatePoint[]) =>
  recordIngestionRun({ dataset: EXPORT_DATASET, status, dataDate: latestDate(points.map((p) => p.tradeDate)), rowCount: points.length });

// 單次請求回傳 1992-01-04 至今全部交易日（約 9,000 筆），整批寫入，寫法同 govBondYield10y。歷史匯率
// 是成交事實，一般不會修正；不帶 force 時同鍵覆寫（shared/upsertRows.ts），真的修了也會進來。
export const ingestDailyUsdTwdRate = async (force = false): Promise<IngestDailyUsdTwdRateResult> => {
  let raw;
  let closingCsv: string;
  try {
    raw = await fetchCbcItem(ITEM_CODE);
    closingCsv = (await fetchOpenDataCsv(CLOSING_FILE_URL)).content;
  } catch (error) {
    await recordRun('failed', []);
    return { success: false, totalPoints: 0, fetched: 0, skipped: 0, error: error instanceof Error ? error.message : String(error) };
  }

  let points;
  try {
    points = addNewerClosings(parseDailyUsdTwdRate(raw), parseUsdTwdClosingFile(closingCsv));
  } catch (error) {
    await recordRun('failed', []);
    return { success: false, totalPoints: 0, fetched: 0, skipped: 0, error: error instanceof Error ? error.message : String(error) };
  }

  let fetched: number;
  let skipped: number;
  if (force) {
    await prisma.$transaction([prisma.dailyUsdTwdRate.deleteMany({}), prisma.dailyUsdTwdRate.createMany({ data: points })], { timeout: 30000 });
    fetched = points.length;
    skipped = 0;
  } else {
    const { inserted, updated } = await upsertRows('DailyUsdTwdRate', ['tradeDate'], points);
    fetched = inserted + updated;
    skipped = points.length - fetched;
  }

  await recordRun('success', points);
  return { success: true, totalPoints: points.length, fetched, skipped };
};
