import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { assertFresh, parseDailyTaibirRate } from '@/domains/dailyTaibirRate/parser';
import { ingestSeries } from '@/shared/ingestSeries';

// 集保結算所「TAIBIR 01／02 歷史利率報價定盤利率」（data.gov.tw 11473、11474），平臺登記的下載網址。只有最近 30 個交易日，停抓太久就缺。
const TAIBIR_URL = 'https://opendata.tdcc.com.tw/getOD.ashx?id=';
export const EXPORT_DATASET = 'v_daily_taibir_rates'; // = export view 名

export const ingestDailyTaibirRate = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const primary = parseDailyTaibirRate((await fetchOpenDataCsv(`${TAIBIR_URL}2-19`)).content, 'primary');
    const secondary = parseDailyTaibirRate((await fetchOpenDataCsv(`${TAIBIR_URL}2-20`)).content, 'secondary');
    for (const points of [primary, secondary]) assertFresh(points, new Date());
    const rows = [...primary, ...secondary];
    return {
      tables: [{ model: 'DailyTaibirRate', keys: ['tradeDate', 'marketType', 'termDays'], rows }],
      dates: rows.map((p) => p.tradeDate),
      sourceLastModified: null,
    };
  });
