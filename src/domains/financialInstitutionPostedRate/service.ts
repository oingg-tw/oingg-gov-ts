import prisma from '@/adapters/prisma/index';
import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseFinancialInstitutionPostedRate } from '@/domains/financialInstitutionPostedRate/parser';
import { createManyChunked } from '@/shared/createManyChunked';
import { recordIngestionRun } from '@/shared/ingestionRun';

// data.gov.tw 資料集 9464，固定路徑 CSV，工作日傍晚換成當天的現行牌告（2026-12-21 是 18:30）。
const POSTED_RATE_CSV_URL = 'https://www.cbc.gov.tw/public/data/OpenData/Rate.csv';
export const EXPORT_DATASET = 'v_financial_institution_posted_rates'; // = export view 名

export interface IngestFinancialInstitutionPostedRateResult {
  success: boolean;
  totalPoints: number;
  error?: string;
}

// 檔案是整批的現況，下架的存期、額度會直接不見，所以每次整批刪除重建，沒有 force。歷年的每日牌告央行有年度 ZIP
// （OpenData/<民國年>Rate.zip），之後要歷史再接。
export const ingestFinancialInstitutionPostedRate = async (): Promise<IngestFinancialInstitutionPostedRateResult> => {
  let sourceLastModified: Date | null = null;
  let parsed: ReturnType<typeof parseFinancialInstitutionPostedRate>;
  try {
    const file = await fetchOpenDataCsv(POSTED_RATE_CSV_URL);
    sourceLastModified = file.lastModified;
    parsed = parseFinancialInstitutionPostedRate(file.content);
  } catch (error) {
    await recordIngestionRun({ dataset: EXPORT_DATASET, status: 'failed', dataDate: null, rowCount: 0, sourceLastModified });
    return { success: false, totalPoints: 0, error: error instanceof Error ? error.message : String(error) };
  }

  const { dataDate, points } = parsed;
  await prisma.$transaction(
    async (tx) => {
      await tx.financialInstitutionPostedRate.deleteMany({});
      await createManyChunked((rows) => tx.financialInstitutionPostedRate.createMany({ data: rows }), points);
    },
    { maxWait: 30000, timeout: 60000 }
  );

  await recordIngestionRun({ dataset: EXPORT_DATASET, status: 'success', dataDate, rowCount: points.length, sourceLastModified });
  return { success: true, totalPoints: points.length };
};
