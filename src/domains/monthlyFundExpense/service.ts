import { fetchSitcaCsv } from '@/adapters/sitca/client';
import { parseMonthlyFundExpense } from '@/domains/monthlyFundExpense/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 投信投顧公會「境內基金各項費用資料」（data.gov.tw 46443），平臺登記的 CSV 下載網址，次月中旬換檔，只有最新一個月。
const CSV_URL = 'https://www.sitca.org.tw/MemberK0000/F/03/46443投信投顧公會境內基金各項費用資料.csv';
export const EXPORT_DATASET = 'v_monthly_fund_expenses'; // = export view 名

export const ingestMonthlyFundExpense = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const { content, lastModified } = await fetchSitcaCsv(CSV_URL);
    const rows = parseMonthlyFundExpense(content);
    return {
      tables: [{ model: 'MonthlyFundExpense', keys: ['year', 'month', 'fundTaxId'], rows }],
      dates: rows.map((p) => monthStart(p.year, p.month)),
      sourceLastModified: lastModified,
    };
  });
