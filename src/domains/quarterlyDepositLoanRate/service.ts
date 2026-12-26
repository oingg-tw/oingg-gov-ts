import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseQuarterlyDepositLoanRate } from '@/domains/quarterlyDepositLoanRate/parser';
import { quarterStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

const CSV_URL = 'https://www.cbc.gov.tw/public/data/OpenData/經研處/EG39Q01.csv'; // data.gov.tw/dataset/6550
export const EXPORT_DATASET = 'v_quarterly_deposit_loan_rates'; // = export view 名

export const ingestQuarterlyDepositLoanRate = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const { content, lastModified } = await fetchOpenDataCsv(CSV_URL);
    const rows = parseQuarterlyDepositLoanRate(content);
    return {
      tables: [{ model: 'QuarterlyDepositLoanRate', keys: ['year', 'quarter', 'institutionType'], rows }],
      dates: rows.map((p) => quarterStart(p.year, p.quarter)),
      sourceLastModified: lastModified,
    };
  });
