import { MOI_STATISTICS_URL } from '@/adapters/moi/statistics';
import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseMonthlyBuildingPermit, type PermitType } from '@/domains/monthlyBuildingPermit/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 內政部「核發建築物建造執照統計─按區域別及用途別分」（data.gov.tw 13481）和「使用執照」（13488），網址是平臺備註寫的查詢網址。
const QUERIES: Record<PermitType, string> = {
  construction: '&funid=c0850101&rdm=qfeJqWob',
  occupancy: '&funid=c0850201&rdm=que6ahar',
};
const LAYOUT = '&fldspc=0,36,&codspc0=0,2,3,2,6,1,9,1,12,1,15,18,'; // 全部欄位、全部地區
// 整段一次抓要 30 秒，離 40 秒逾時太近，所以分段。最後一段的迄期開放到民國 199 年。
// shortcut: 最後一段每年多約 1.5 秒，到民國 125 年左右再切一段
const PERIODS = ['&ym=9500&ymt=10412', '&ym=10500&ymt=11412', '&ym=11500&ymt=19912'];
export const EXPORT_DATASET = 'v_monthly_building_permits'; // = export view 名

const load = async (permitType: PermitType) => {
  const rows = [];
  for (const period of PERIODS) {
    const { content } = await fetchOpenDataCsv(`${MOI_STATISTICS_URL}${QUERIES[permitType]}${LAYOUT}${period}`);
    rows.push(...parseMonthlyBuildingPermit(content, permitType));
  }
  return rows;
};

export const ingestMonthlyBuildingPermit = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const rows = (await Promise.all([load('construction'), load('occupancy')])).flat();
    return {
      tables: [{ model: 'MonthlyBuildingPermit', keys: ['year', 'month', 'permitType', 'countyName', 'buildingUse'], rows }],
      dates: rows.map((p) => monthStart(p.year, p.month)),
      sourceLastModified: null,
    };
  });
