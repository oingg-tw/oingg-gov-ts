import { MOI_STATISTICS_URL } from '@/adapters/moi/statistics';
import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseMonthlyBuildingStart } from '@/domains/monthlyBuildingStart/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 內政部「建築物開工統計─按區域別及構造別分」（data.gov.tw 13490），網址是平臺備註寫的查詢網址；fldspc 只要四個合計欄，不要各種構造。
// 月資料從 98 年 1 月起，整段約 4 秒。
const URL = `${MOI_STATISTICS_URL}&funid=c0850402&rdm=ef9tYpje&fldspc=0,1,8,1,16,1,24,1,&codspc0=0,2,3,2,6,1,9,1,12,1,15,18,&ym=9800&ymt=19912`;
export const EXPORT_DATASET = 'v_monthly_building_starts'; // = export view 名

export const ingestMonthlyBuildingStart = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const rows = parseMonthlyBuildingStart((await fetchOpenDataCsv(URL)).content);
    return {
      tables: [{ model: 'MonthlyBuildingStart', keys: ['year', 'month', 'countyName'], rows }],
      dates: rows.map((p) => monthStart(p.year, p.month)),
      sourceLastModified: null,
    };
  });
