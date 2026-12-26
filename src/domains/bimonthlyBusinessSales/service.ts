import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseBusinessSales, type MonthlyBusinessSalesPoint } from '@/domains/bimonthlyBusinessSales/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 財政部統計處「營利事業家數／銷售額－按地區別及稅務行業別分」（data.gov.tw 8468、90558、161861），財政統計資料庫的查詢網址。
// 平臺登記的那條只給全國總計，加上 codlst0（全選行業）和 fldlst（只選全國的家數、銷售額兩欄）才有各行業。
// 縣市別也查得到，但兩個月就要 25 秒、全部約 135 萬列，等有人要用再收。
const QUERY = 'https://web02.mof.gov.tw/njswww/webMain.aspx?sys=220&kind=21&type=6&cycle=41&outmode=12&compmode=00&outkind=3&utf=1';
const NATIONAL_ALL_INDUSTRIES = `&codlst0=${'1'.repeat(400)}&fldlst=1${'0'.repeat(22)}1${'0'.repeat(22)}`;
// 行業分類每改版一次就換一張表，期間是民國年月；最後一段的迄期開放到民國 199 年。
const TABLES = [
  { classificationVersion: 7, funid: 'i0507', from: '10200', to: '10412' },
  { classificationVersion: 7, funid: 'i0507', from: '10500', to: '10612' },
  { classificationVersion: 8, funid: 'i0509', from: '10700', to: '10912' },
  { classificationVersion: 8, funid: 'i0509', from: '11000', to: '11112' },
  // shortcut: 第 9 次分類一段抓完，每多一年約多 2 秒，到民國 120 年左右再切
  { classificationVersion: 9, funid: 'i0520', from: '11200', to: '19912' },
];
export const EXPORT_DATASET = 'v_bimonthly_business_sales_by_industry'; // = export view 名

export const ingestBimonthlyBusinessSales = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const rows: MonthlyBusinessSalesPoint[] = [];
    for (const { classificationVersion, funid, from, to } of TABLES) {
      const { content } = await fetchOpenDataCsv(`${QUERY}&funid=${funid}${NATIONAL_ALL_INDUSTRIES}&ym=${from}&ymt=${to}`);
      const points = parseBusinessSales(content, classificationVersion);
      if (points.length === 0) throw new Error(`營利事業銷售額第 ${classificationVersion} 次分類（${from} 起）沒有資料列。`);
      rows.push(...points);
    }
    return {
      tables: [{ model: 'MonthlyBusinessSales', keys: ['year', 'month', 'taxIndustryLevel', 'taxIndustryCode'], rows }],
      dates: rows.map((p) => monthStart(p.year, p.month)),
      sourceLastModified: null,
    };
  });
