import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseMonthlyDomesticBankOverdueLoan } from '@/domains/monthlyDomesticBankOverdueLoan/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

const CSV_URL = 'https://www.cbc.gov.tw/public/data/OpenData/金檢處/本國銀行逾放比率序時表.csv'; // data.gov.tw/dataset/13659
export const EXPORT_DATASET = 'v_monthly_domestic_bank_overdue_loans'; // = export view 名

export const ingestMonthlyDomesticBankOverdueLoan = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const { content, lastModified } = await fetchOpenDataCsv(CSV_URL);
    const rows = parseMonthlyDomesticBankOverdueLoan(content);
    return {
      tables: [{ model: 'MonthlyDomesticBankOverdueLoan', keys: ['year', 'month'], rows }],
      dates: rows.map((p) => monthStart(p.year, p.month)),
      sourceLastModified: lastModified,
    };
  });
