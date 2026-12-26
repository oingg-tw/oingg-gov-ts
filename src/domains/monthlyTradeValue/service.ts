import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseMonthlyTradeValue } from '@/domains/monthlyTradeValue/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 財政部統計處「進出口貿易值_按國際商品統一分類制度(HS)分」（data.gov.tw 8383），財政統計資料庫的查詢網址。平臺登記的那條只給總計，
// 加上 codlst1（每個貨品一個 1，給 140 個就是全選）才有各類、各章。ym=9000 是從民國 90 年起，一次給整段，約 13 秒。
const TRADE_VALUE_URL =
  'https://web02.mof.gov.tw/njswww/webMain.aspx?sys=220&ym=9000&kind=21&type=4&funid=i8141&cycle=41&outmode=12&compmode=00&outkind=1&fld0=1&codlst0=11' +
  `&codlst1=${'1'.repeat(140)}&utf=1`;
export const EXPORT_DATASET = 'v_monthly_trade_values_by_commodity'; // = export view 名

export const ingestMonthlyTradeValue = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const rows = parseMonthlyTradeValue((await fetchOpenDataCsv(TRADE_VALUE_URL)).content);
    return {
      tables: [{ model: 'MonthlyTradeValue', keys: ['year', 'month', 'tradeFlow', 'commodityLevel', 'commodityCode'], rows }],
      dates: rows.map((p) => monthStart(p.year, p.month)),
      sourceLastModified: null,
    };
  });
