import { fetchDgbasXml } from '@/adapters/dgbas/client';
import { parseMonthlyConstructionCostIndex } from '@/domains/monthlyConstructionCostIndex/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 主計總處「營造工程物價指數」（data.gov.tw 8246），平臺登記的固定路徑 XML，每次都是整段歷史（1991-01 起）。
const CONSTRUCTION_COST_XML_URL = 'https://ws.dgbas.gov.tw/001/Upload/461/relfile/11525/230553/pr0501a1m.xml';
export const EXPORT_DATASET = 'v_monthly_construction_cost_indices'; // = export view 名

export const ingestMonthlyConstructionCostIndex = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const rows = parseMonthlyConstructionCostIndex(await fetchDgbasXml(CONSTRUCTION_COST_XML_URL));
    return {
      tables: [{ model: 'MonthlyConstructionCostIndex', keys: ['year', 'month', 'itemCode'], rows }],
      dates: rows.map((p) => monthStart(p.year, p.month)),
      sourceLastModified: null,
    };
  });
