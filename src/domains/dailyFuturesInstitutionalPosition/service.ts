import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseDailyFuturesInstitutionalPosition } from '@/domains/dailyFuturesInstitutionalPosition/parser';
import { ingestSeries } from '@/shared/ingestSeries';

// 期交所「期貨市場三大法人-區分各期貨契約-依日期」（data.gov.tw 11596），平臺登記的下載網址。檔案只有最新一個交易日，漏抓一天就少一天。
const CSV_URL = 'https://www.taifex.com.tw/data_gov/taifex_open_data.asp?data_name=MarketDataOfMajorInstitutionalTradersDetailsOfFuturesContractsBytheDate';
export const EXPORT_DATASET = 'v_daily_futures_institutional_positions'; // = export view 名

export const ingestDailyFuturesInstitutionalPosition = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const { content, lastModified } = await fetchOpenDataCsv(CSV_URL);
    const rows = parseDailyFuturesInstitutionalPosition(content);
    return { tables: [{ model: 'DailyFuturesInstitutionalPosition', keys: ['tradeDate', 'productName', 'investorType'], rows }], dates: rows.map((p) => p.tradeDate), sourceLastModified: lastModified };
  });
