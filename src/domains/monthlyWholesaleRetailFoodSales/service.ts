import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseMonthlyWholesaleRetailFoodSales } from '@/domains/monthlyWholesaleRetailFoodSales/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 經濟部統計處「批發、零售及餐飲業營業額」（data.gov.tw 6842），平臺登記的下載網址，整段歷史，每月 23 日前後更新上個月。
const SALES_CSV_URL = 'https://service.moea.gov.tw/EE520/opendata/ea.csv';
export const EXPORT_DATASET = 'v_monthly_wholesale_retail_food_sales'; // = export view 名

export const ingestMonthlyWholesaleRetailFoodSales = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const { content, lastModified } = await fetchOpenDataCsv(SALES_CSV_URL);
    const rows = parseMonthlyWholesaleRetailFoodSales(content);
    return {
      tables: [{ model: 'MonthlyWholesaleRetailFoodSales', keys: ['year', 'month', 'standardIndustryCode'], rows }],
      dates: rows.map((p) => monthStart(p.year, p.month)),
      sourceLastModified: lastModified,
    };
  });
