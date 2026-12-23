import { MOI_STATISTICS_URL } from '@/adapters/moi/statistics';
import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseMonthlyBuildingSaleRegistration } from '@/domains/monthlyBuildingSaleRegistration/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 內政部「建物所有權登記─按區域別登記項目別分」（data.gov.tw 13898），網址是平臺備註寫的查詢網址；codspc1=3,1 只要「買賣」這一項
// （平臺寫的 0,14 是全部 14 項，整段歷史要 38 秒）。月資料從 88 年 1 月起。
const URL = `${MOI_STATISTICS_URL}&funid=c0510302&rdm=qmpm9eeb&fldlst=11&codspc0=0,2,3,2,6,1,9,1,12,1,15,16,&codspc1=3,1,&ym=8800&ymt=19912`;
export const EXPORT_DATASET = 'v_monthly_building_sale_registrations'; // = export view 名

export const ingestMonthlyBuildingSaleRegistration = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const rows = parseMonthlyBuildingSaleRegistration((await fetchOpenDataCsv(URL)).content);
    return {
      tables: [{ model: 'MonthlyBuildingSaleRegistration', keys: ['year', 'month', 'countyName'], rows }],
      dates: rows.map((p) => monthStart(p.year, p.month)),
      sourceLastModified: null,
    };
  });
