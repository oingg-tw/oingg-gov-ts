import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseDailyUsTreasuryYield10y } from '@/domains/dailyUsTreasuryYield10y/parser';
import { ingestSeries } from '@/shared/ingestSeries';

// 美國財政部每日票面殖利率曲線（Daily Treasury Par Yield Curve Rates），利率頁「Download CSV」用的網址，all 是 1990-01-02 起
// 的整段歷史（約 630 KB）。不用金鑰；robots.txt 全部開放；美國聯邦政府著作。
const YIELD_CURVE_CSV_URL =
  'https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/all/all?type=daily_treasury_yield_curve&field_tdr_date_value=all&page&_format=csv';
export const EXPORT_DATASET = 'v_daily_us_treasury_yields_10y'; // = export view 名

export const ingestDailyUsTreasuryYield10y = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const { content, lastModified } = await fetchOpenDataCsv(YIELD_CURVE_CSV_URL);
    const rows = parseDailyUsTreasuryYield10y(content);
    return { tables: [{ model: 'DailyUsTreasuryYield10y', keys: ['tradeDate'], rows }], dates: rows.map((p) => p.tradeDate), sourceLastModified: lastModified };
  });
