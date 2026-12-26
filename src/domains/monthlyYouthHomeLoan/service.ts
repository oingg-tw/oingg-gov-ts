import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { assertRecent, parseMonthlyYouthHomeLoan } from '@/domains/monthlyYouthHomeLoan/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 財政部國庫署「青年安心成家貸款」（data.gov.tw 7383），平臺登記的下載網址，只有最新一個月，漏掉的月份補不回來。
const YOUTH_HOME_LOAN_CSV_URL = 'https://newgovshare.nta.gov.tw/tdqi/opendata/D5_01.csv';
export const EXPORT_DATASET = 'v_monthly_youth_home_loans'; // = export view 名

export const ingestMonthlyYouthHomeLoan = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const { content, lastModified } = await fetchOpenDataCsv(YOUTH_HOME_LOAN_CSV_URL);
    const rows = parseMonthlyYouthHomeLoan(content);
    assertRecent(rows, new Date());
    return {
      tables: [{ model: 'MonthlyYouthHomeLoan', keys: ['year', 'month', 'bankName'], rows }],
      dates: rows.map((p) => monthStart(p.year, p.month)),
      sourceLastModified: lastModified,
    };
  });
