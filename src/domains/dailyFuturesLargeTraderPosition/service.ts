import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseDailyFuturesLargeTraderPosition } from '@/domains/dailyFuturesLargeTraderPosition/parser';
import { ingestSeries } from '@/shared/ingestSeries';

// 期交所「期貨大額交易人未沖銷部位資料」（data.gov.tw 11337），平臺登記的下載網址。檔案只有最新一個交易日，漏抓一天就少一天；含個股期貨，一天約 1,400 列。
const CSV_URL = 'https://www.taifex.com.tw/data_gov/taifex_open_data.asp?data_name=OpenInterestOfLargeTradersFutures';
export const EXPORT_DATASET = 'v_daily_futures_large_trader_positions'; // = export view 名

export const ingestDailyFuturesLargeTraderPosition = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const { content, lastModified } = await fetchOpenDataCsv(CSV_URL);
    const rows = parseDailyFuturesLargeTraderPosition(content);
    return { tables: [{ model: 'DailyFuturesLargeTraderPosition', keys: ['tradeDate', 'contractCode', 'expiryCode', 'traderType'], rows }], dates: rows.map((p) => p.tradeDate), sourceLastModified: lastModified };
  });
