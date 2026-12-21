import prisma from '@/adapters/prisma/index';
import { upsertRows } from '@/shared/upsertRows';
import { fetchSitcaCsv } from '@/adapters/sitca/client';
import { parseFundDistribution } from '@/domains/fundDistribution/parser';
import type { FundDistributionPoint } from '@/domains/fundDistribution/types';
import { latestDate, recordIngestionRun, type RunStatus } from '@/shared/ingestionRun';

// data.gov.tw 資料集 160547，固定路徑 CSV，無查詢參數。使用者 2026-12-21 決定投信投顧公會網站在平臺登記的資料集
// 都歸 gov（之前在 oingg-fundclear-ts，只取 ETF，排程 10-30 起停）。這份檔案是滾動窗口：2026-12-21 抓到的配息
// 基準日是 10-30～11-30，約一個月，不是完整歷史，所以要天天抓才累積得起來，停掉的那段補不回來。
const FUND_DISTRIBUTION_CSV_URL = 'https://www.sitca.org.tw/MemberK0000/F/03/160547投信投顧公會境內基金配息資料.csv';
export const EXPORT_DATASET = 'v_fund_distributions'; // = export view 名（詞彙表：鍵跟著 view 改名）

export interface IngestFundDistributionResult {
  success: boolean;
  totalPoints: number;
  fetched: number;
  skipped: number;
  error?: string;
}

const recordRun = (status: RunStatus, points: FundDistributionPoint[], sourceLastModified: Date | null) =>
  recordIngestionRun({ dataset: EXPORT_DATASET, status, dataDate: latestDate(points.map((p) => p.recordDate)), rowCount: points.length, sourceLastModified });

// 不 force 時同鍵覆寫（shared/upsertRows.ts），衝突鍵是 (fund_tax_id, record_date)：公會更正金額或日期時會進來。
// force 只刪這份檔案裡有的配息基準日再重寫，窗口以外的歷史來源補不回來，不能整表刪。
export const ingestFundDistribution = async (force = false): Promise<IngestFundDistributionResult> => {
  let csv: string;
  let sourceLastModified: Date | null;
  try {
    const fetched = await fetchSitcaCsv(FUND_DISTRIBUTION_CSV_URL);
    csv = fetched.content;
    sourceLastModified = fetched.lastModified;
  } catch (error) {
    await recordRun('failed', [], null);
    return { success: false, totalPoints: 0, fetched: 0, skipped: 0, error: error instanceof Error ? error.message : String(error) };
  }

  let points: FundDistributionPoint[];
  try {
    points = parseFundDistribution(csv);
  } catch (error) {
    await recordRun('failed', [], sourceLastModified);
    return { success: false, totalPoints: 0, fetched: 0, skipped: 0, error: error instanceof Error ? error.message : String(error) };
  }

  const data = points.map((p) => ({ ...p }));
  let fetchedCount: number;
  let skipped: number;
  if (force) {
    const recordDates = [...new Set(points.map((p) => p.recordDate.getTime()))].map((t) => new Date(t));
    await prisma.$transaction(
      [prisma.fundDistribution.deleteMany({ where: { recordDate: { in: recordDates } } }), prisma.fundDistribution.createMany({ data })],
      { timeout: 30000 }
    );
    fetchedCount = points.length;
    skipped = 0;
  } else {
    const { inserted, updated } = await upsertRows('FundDistribution', ['fundTaxId', 'recordDate'], data);
    fetchedCount = inserted + updated;
    skipped = points.length - fetchedCount;
  }

  await recordRun('success', points, sourceLastModified);
  return { success: true, totalPoints: points.length, fetched: fetchedCount, skipped };
};
