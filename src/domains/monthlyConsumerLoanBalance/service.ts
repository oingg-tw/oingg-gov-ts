import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseMonthlyConsumerLoanBalance } from '@/domains/monthlyConsumerLoanBalance/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 央行「消費者貸款及建築貸款餘額」（data.gov.tw 6549），平臺登記的下載網址，整段歷史，每月月底換檔。
const LOAN_BALANCE_CSV_URL = 'https://www.cbc.gov.tw/public/data/OpenData/經研處/EF99M01.csv';
export const EXPORT_DATASET = 'v_monthly_consumer_loan_balances'; // = export view 名

export const ingestMonthlyConsumerLoanBalance = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const { content, lastModified } = await fetchOpenDataCsv(LOAN_BALANCE_CSV_URL);
    const rows = parseMonthlyConsumerLoanBalance(content);
    return {
      tables: [{ model: 'MonthlyConsumerLoanBalance', keys: ['year', 'month', 'loanType'], rows }],
      dates: rows.map((p) => monthStart(p.year, p.month)),
      sourceLastModified: lastModified,
    };
  });
