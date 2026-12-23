import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseMonthlyLaborFundSectorWeight } from '@/domains/monthlyLaborFundSectorWeight/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 勞動部勞動基金運用局「勞工退休基金國內投資股票類別」（data.gov.tw 30814），平臺登記的 CSV 下載網址，每月 1 日前後更新。檔案只有最新一個月。
const CSV_URL = 'https://apiservice.mol.gov.tw/OdService/download/A17030000J-000036-HNR';
export const EXPORT_DATASET = 'v_monthly_labor_fund_sector_weights'; // = export view 名

export const ingestMonthlyLaborFundSectorWeight = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const { content, lastModified } = await fetchOpenDataCsv(CSV_URL);
    const rows = parseMonthlyLaborFundSectorWeight(content);
    return {
      tables: [{ model: 'MonthlyLaborFundSectorWeight', keys: ['year', 'month', 'category'], rows }],
      dates: rows.map((p) => monthStart(p.year, p.month)),
      sourceLastModified: lastModified,
    };
  });
