import { readFile } from 'node:fs/promises';
import { assertRecent, parseLifeInsurerOverview, parseNonLifeInsurerOverview, parseQuarterlyInsurerFinancial } from '@/domains/insurerFinancial/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 保險業公開資訊觀測站的 JSON（data.gov.tw 7190 財務報表摘要、7194 壽險業務概況、7193 產險業務概況），每家公司只有最新一期。
// 觀測站從 Cloud Run（新加坡）連不上，2026-12-26 試四次都逾時，從台灣正常，所以跟銀行局的檔一樣放在 repo、隨映像部署，換檔見 data/README.md。
// 7191、7192 財務業務指標不收：官方網頁上的欄名跟數值就對不起來（每家的「淨利變動率」都在 98～102），而且多半是 N/A。
const FILES = 'data/insurer';
export const EXPORT_DATASET = 'v_quarterly_insurer_financials'; // = export view 名；v_annual_insurer_business_overviews 同一次匯入寫

const load = async (file: string): Promise<string> => (await readFile(`${FILES}/${file}`, 'utf8')).replace(/^\uFEFF/, '');

export const ingestInsurerFinancial = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const financials = parseQuarterlyInsurerFinancial(await load('json-06021011.json'));
    assertRecent(financials, new Date());
    const overviews = [...parseLifeInsurerOverview(await load('json-07011010.json')), ...parseNonLifeInsurerOverview(await load('json-07010801.json'))];
    return {
      tables: [
        { model: 'QuarterlyInsurerFinancial', keys: ['year', 'quarter', 'insurerName'], rows: financials },
        { model: 'AnnualInsurerBusinessOverview', keys: ['year', 'insurerName'], rows: overviews },
      ],
      dates: financials.map((p) => monthStart(p.year, p.quarter * 3)),
      sourceLastModified: null,
    };
  });
