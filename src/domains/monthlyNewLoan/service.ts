import prisma from '@/adapters/prisma/index';
import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseMonthlyNewLoanByAge, parseMonthlyNewMortgageByCounty } from '@/domains/monthlyNewLoan/parser';
import type { MonthlyNewLoanByAgePoint, MonthlyNewMortgageByCountyPoint } from '@/domains/monthlyNewLoan/types';
import { createManyChunked } from '@/shared/createManyChunked';
import { latestDate, monthStart, recordIngestionRun } from '@/shared/ingestionRun';

// data.gov.tw 資料集 21946（房貸年齡別）、24633（個人信貸年齡別）、21948（房貸縣市別），固定路徑 CSV，每份都是整段歷史。
// 平臺登記每 3 個月更新一次；2026-12-22 抓到的還是 9 月中的檔，房貸到 2026-06、信貸到 2026-07。
const JCIC_FILES = 'https://www.jcic.org.tw/jcweb/en/services/inquiry/public/files';
// = export view 名。房貸縣市別（v_monthly_new_mortgages_by_county）同一次匯入寫，沒有自己的紀錄，做法同 v_monthly_cpi_items。
export const EXPORT_DATASET = 'v_monthly_new_loans_by_age';

export interface IngestMonthlyNewLoanResult {
  success: boolean;
  totalPoints: number;
  error?: string;
}

// 每次整批刪除重建，沒有 force：三份加起來約 5,500 列，修正值和來源刪掉的列都直接跟上。
export const ingestMonthlyNewLoan = async (): Promise<IngestMonthlyNewLoanResult> => {
  let sourceLastModified: Date | null = null;
  let byAge: MonthlyNewLoanByAgePoint[];
  let byCounty: MonthlyNewMortgageByCountyPoint[];
  try {
    const mortgageByAge = await fetchOpenDataCsv(`${JCIC_FILES}/NewMortgage_Age.CSV`);
    const personalLoanByAge = await fetchOpenDataCsv(`${JCIC_FILES}/Credit_New_Age.CSV`);
    const mortgageByCounty = await fetchOpenDataCsv(`${JCIC_FILES}/NewMortgage_Location.CSV`);
    sourceLastModified = latestDate([mortgageByAge.lastModified, personalLoanByAge.lastModified, mortgageByCounty.lastModified]);
    byAge = [...parseMonthlyNewLoanByAge(mortgageByAge.content, 'mortgage'), ...parseMonthlyNewLoanByAge(personalLoanByAge.content, 'personal_loan')];
    byCounty = parseMonthlyNewMortgageByCounty(mortgageByCounty.content);
  } catch (error) {
    await recordIngestionRun({ dataset: EXPORT_DATASET, status: 'failed', dataDate: null, rowCount: 0, sourceLastModified });
    return { success: false, totalPoints: 0, error: error instanceof Error ? error.message : String(error) };
  }

  await prisma.$transaction(
    async (tx) => {
      await tx.monthlyNewLoanByAge.deleteMany({});
      await createManyChunked((rows) => tx.monthlyNewLoanByAge.createMany({ data: rows }), byAge);
      await tx.monthlyNewMortgageByCounty.deleteMany({});
      await createManyChunked((rows) => tx.monthlyNewMortgageByCounty.createMany({ data: rows }), byCounty);
    },
    { maxWait: 30000, timeout: 60000 }
  );

  const dataDate = latestDate(byAge.map((p) => monthStart(p.year, p.month)));
  await recordIngestionRun({ dataset: EXPORT_DATASET, status: 'success', dataDate, rowCount: byAge.length, sourceLastModified });
  return { success: true, totalPoints: byAge.length + byCounty.length };
};
