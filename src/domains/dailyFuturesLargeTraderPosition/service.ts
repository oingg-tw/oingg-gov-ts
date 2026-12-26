import { assertTaifexFresh, fetchTaifexCsv } from '@/adapters/taifex/client';
import { parseDailyFuturesLargeTraderPosition } from '@/domains/dailyFuturesLargeTraderPosition/parser';
import { ingestSeries } from '@/shared/ingestSeries';

// 期交所「期貨大額交易人未沖銷部位資料」（data.gov.tw 11337），抓官方 OpenAPI（見 adapters/taifex）。檔案只有最新一個交易日，漏抓一天就少一天；含個股期貨，一天約 1,400 列。
export const EXPORT_DATASET = 'v_daily_futures_large_trader_positions'; // = export view 名

export const ingestDailyFuturesLargeTraderPosition = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const { content, lastModified } = await fetchTaifexCsv('OpenInterestOfLargeTradersFutures');
    const rows = parseDailyFuturesLargeTraderPosition(content);
    await assertTaifexFresh(rows.map((p) => p.tradeDate));
    return { tables: [{ model: 'DailyFuturesLargeTraderPosition', keys: ['tradeDate', 'contractCode', 'expiryCode', 'traderType'], rows }], dates: rows.map((p) => p.tradeDate), sourceLastModified: lastModified };
  });
