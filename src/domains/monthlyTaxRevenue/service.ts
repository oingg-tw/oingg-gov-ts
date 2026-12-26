import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseMonthlyTaxRevenue } from '@/domains/monthlyTaxRevenue/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 財政部統計處「全國賦稅收入實徵淨額日曆年別-按稅目別與地區別分」（data.gov.tw 6742）。登記的網址只選了總計，
// codlst0、fldlst 給一長串 1 就是全部地區、全部稅目。次月中旬公布。
const ALL = '1'.repeat(60);
const QUERY = `https://web02.mof.gov.tw/njswww/webMain.aspx?sys=220&kind=21&type=5&funid=i0424&cycle=41&outmode=12&compmode=00&outkind=2&fldspc=0&utf=1&codlst0=${ALL}&fldlst=${ALL}`;
// 整段一次抓要 57 秒，超過 40 秒逾時，所以分段，一段約 15～20 秒。最後一段的迄期開放到民國 199 年。
// shortcut: 最後一段每年多約 2 秒，到民國 122 年左右再切一段
const PERIODS = ['&ym=9001&ymt=9612', '&ym=9701&ymt=10312', '&ym=10401&ymt=11012', '&ym=11101&ymt=19912'];
export const EXPORT_DATASET = 'v_monthly_tax_revenues_by_county'; // = export view 名

export const ingestMonthlyTaxRevenue = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const files = await Promise.all(PERIODS.map((period) => fetchOpenDataCsv(`${QUERY}${period}`)));
    const rows = files.flatMap(({ content }) => parseMonthlyTaxRevenue(content));
    return {
      tables: [{ model: 'MonthlyTaxRevenue', keys: ['year', 'month', 'regionName', 'taxItem'], rows }],
      dates: rows.map((p) => monthStart(p.year, p.month)),
      sourceLastModified: null,
    };
  });
