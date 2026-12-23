import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseMonthlyLaborPensionFundReturn } from '@/domains/monthlyLaborPensionFundReturn/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 勞動部勞動基金運用局「新制勞工退休基金歷年最近月份收益率」（data.gov.tw 6449），平臺登記的 CSV 下載網址，每月 1 日前後更新。檔案是整段歷史。
const CSV_URL = 'https://apiservice.mol.gov.tw/OdService/download/A17000000J-020044-Wkt';
export const EXPORT_DATASET = 'v_monthly_labor_pension_fund_returns'; // = export view 名

export const ingestMonthlyLaborPensionFundReturn = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const { content, lastModified } = await fetchOpenDataCsv(CSV_URL);
    const rows = parseMonthlyLaborPensionFundReturn(content);
    return {
      tables: [{ model: 'MonthlyLaborPensionFundReturn', keys: ['year', 'month'], rows }],
      dates: rows.map((p) => monthStart(p.year, p.month)),
      sourceLastModified: lastModified,
    };
  });
