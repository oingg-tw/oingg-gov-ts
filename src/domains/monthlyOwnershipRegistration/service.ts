import { MOI_STATISTICS_URL } from '@/adapters/moi/statistics';
import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseMonthlyOwnershipRegistration, type MonthlyOwnershipRegistrationPoint, type PropertyType } from '@/domains/monthlyOwnershipRegistration/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 內政部「建物所有權登記」（data.gov.tw 13898）和「土地所有權登記」（13867），按區域別、登記項目別分，網址是平臺備註寫的查詢網址。
const QUERIES: Record<PropertyType, string> = {
  building: '&funid=c0510302&rdm=qmpm9eeb',
  land: '&funid=c0510202&rdm=eel5goeA',
};
const LAYOUT = '&fldlst=11&codspc0=0,2,3,2,6,1,9,1,12,1,15,16,&codspc1=0,14,'; // 全部地區、全部登記項目
// 整段一次抓要 38 秒，離 40 秒逾時太近，所以分段，一段約 10 秒。最後一段的迄期開放到民國 199 年。
// shortcut: 最後一段每年多約 1.5 秒，到民國 125 年左右再切一段
const PERIODS = ['&ym=8800&ymt=9412', '&ym=9500&ymt=10112', '&ym=10200&ymt=10812', '&ym=10900&ymt=19912'];
export const EXPORT_DATASET = 'v_monthly_ownership_registrations'; // = export view 名

const load = async (propertyType: PropertyType): Promise<MonthlyOwnershipRegistrationPoint[]> => {
  const rows: MonthlyOwnershipRegistrationPoint[] = [];
  for (const period of PERIODS) {
    const { content } = await fetchOpenDataCsv(`${MOI_STATISTICS_URL}${QUERIES[propertyType]}${LAYOUT}${period}`);
    rows.push(...parseMonthlyOwnershipRegistration(content, propertyType));
  }
  return rows;
};

export const ingestMonthlyOwnershipRegistration = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const rows = (await Promise.all([load('building'), load('land')])).flat();
    return {
      tables: [{ model: 'MonthlyOwnershipRegistration', keys: ['year', 'month', 'propertyType', 'countyCode', 'registrationType'], rows }],
      dates: rows.map((p) => monthStart(p.year, p.month)),
      sourceLastModified: null,
    };
  });
