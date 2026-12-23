import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseDailyTaiexOptionPutCallRatio } from '@/domains/dailyTaiexOptionPutCallRatio/parser';
import { ingestSeries } from '@/shared/ingestSeries';

// 期交所「臺指選擇權Put/Call比」（data.gov.tw 11322），平臺登記的下載網址。檔案有最近約一個月。
const CSV_URL = 'https://www.taifex.com.tw/data_gov/taifex_open_data.asp?data_name=PutCallRatio';
export const EXPORT_DATASET = 'v_daily_taiex_option_put_call_ratios'; // = export view 名

export const ingestDailyTaiexOptionPutCallRatio = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const { content, lastModified } = await fetchOpenDataCsv(CSV_URL);
    const rows = parseDailyTaiexOptionPutCallRatio(content);
    return { tables: [{ model: 'DailyTaiexOptionPutCallRatio', keys: ['tradeDate'], rows }], dates: rows.map((p) => p.tradeDate), sourceLastModified: lastModified };
  });
