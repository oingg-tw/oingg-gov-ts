import { MOI_STATISTICS_URL } from '@/adapters/moi/statistics';
import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseAnnualLifeExpectancy } from '@/domains/annualLifeExpectancy/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 內政部「臺灣地區平均餘命－按性別、單一年齡別」（data.gov.tw 14250），備註寫的查詢網址，民國 59 年起，每年約 8 月公布前一年。
const URL = `${MOI_STATISTICS_URL.replace('cycle=41', 'cycle=4')}&funid=c1210102&rdm=e5uekWfl&fldlst=111&codspc0=1,91,&ym=5900&ymt=19900`;
export const EXPORT_DATASET = 'v_annual_life_expectancies'; // = export view 名

export const ingestAnnualLifeExpectancy = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const rows = parseAnnualLifeExpectancy((await fetchOpenDataCsv(URL)).content);
    return { tables: [{ model: 'AnnualLifeExpectancy', keys: ['year', 'age'], rows }], dates: rows.map((p) => monthStart(p.year, 12)), sourceLastModified: null };
  });
