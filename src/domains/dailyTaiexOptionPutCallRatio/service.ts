import { assertTaifexFresh, fetchTaifexCsv } from '@/adapters/taifex/client';
import { parseDailyTaiexOptionPutCallRatio } from '@/domains/dailyTaiexOptionPutCallRatio/parser';
import { ingestSeries } from '@/shared/ingestSeries';

// 期交所「臺指選擇權Put/Call比」（data.gov.tw 11322），抓官方 OpenAPI（見 adapters/taifex）。檔案有最近約一個月。
export const EXPORT_DATASET = 'v_daily_taiex_option_put_call_ratios'; // = export view 名

export const ingestDailyTaiexOptionPutCallRatio = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const { content, lastModified } = await fetchTaifexCsv('PutCallRatio');
    const rows = parseDailyTaiexOptionPutCallRatio(content);
    await assertTaifexFresh(rows.map((p) => p.tradeDate));
    return { tables: [{ model: 'DailyTaiexOptionPutCallRatio', keys: ['tradeDate'], rows }], dates: rows.map((p) => p.tradeDate), sourceLastModified: lastModified };
  });
