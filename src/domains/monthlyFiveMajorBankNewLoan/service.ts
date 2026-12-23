import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseMonthlyFiveMajorBankNewLoan } from '@/domains/monthlyFiveMajorBankNewLoan/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 央行「五大銀行新承做放款金額與利率」（data.gov.tw 6551），平臺登記的下載網址，整段歷史，每月月底換檔。
const NEW_LOAN_CSV_URL = 'https://www.cbc.gov.tw/public/data/OpenData/經研處/EH45M01.csv';
export const EXPORT_DATASET = 'v_monthly_five_major_bank_new_loans'; // = export view 名

export const ingestMonthlyFiveMajorBankNewLoan = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const { content, lastModified } = await fetchOpenDataCsv(NEW_LOAN_CSV_URL);
    const rows = parseMonthlyFiveMajorBankNewLoan(content);
    return {
      tables: [{ model: 'MonthlyFiveMajorBankNewLoan', keys: ['year', 'month', 'loanType'], rows }],
      dates: rows.map((p) => monthStart(p.year, p.month)),
      sourceLastModified: lastModified,
    };
  });
