import { parseLifeInsurerOverview, parseNonLifeInsurerOverview, parseQuarterlyInsurerFinancial } from '@/domains/insurerFinancial/parser';
import { fetchUpstream } from '@/shared/bronze';
import { OUTBOUND_USER_AGENT } from '@/shared/config';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 保險業公開資訊觀測站的 JSON（data.gov.tw 7190 財務報表摘要、7194 壽險業務概況、7193 產險業務概況），每家公司只有最新一期。
// 7191、7192 財務業務指標不收：官方網頁上的欄名跟數值就對不起來（每家的「淨利變動率」都在 98～102），而且多半是 N/A。
const FILES = 'https://ins-info.ib.gov.tw/opendata';
export const EXPORT_DATASET = 'v_quarterly_insurer_financials'; // = export view 名；v_annual_insurer_business_overviews 同一次匯入寫

const load = async (file: string): Promise<string> => {
  const response = await fetchUpstream(`${FILES}/${file}`, 'json', { headers: { 'User-Agent': OUTBOUND_USER_AGENT } });
  if (!response.ok) throw new Error(`保險業公開資訊觀測站 ${file} 下載失敗：HTTP ${response.status}`);
  return new TextDecoder().decode(response.body);
};

export const ingestInsurerFinancial = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const financials = parseQuarterlyInsurerFinancial(await load('json-06021011.aspx'));
    const overviews = [...parseLifeInsurerOverview(await load('json-07011010.aspx')), ...parseNonLifeInsurerOverview(await load('json-07010801.aspx'))];
    return {
      tables: [
        { model: 'QuarterlyInsurerFinancial', keys: ['year', 'quarter', 'insurerName'], rows: financials },
        { model: 'AnnualInsurerBusinessOverview', keys: ['year', 'insurerName'], rows: overviews },
      ],
      dates: financials.map((p) => monthStart(p.year, p.quarter * 3)),
      sourceLastModified: null,
    };
  });
