import type { QuarterlyUsGnpDeflatorPoint } from '@/domains/quarterlyUsGnpDeflator/types';
import { parseFredCsv } from '@/adapters/fred/client';

export const FRED_SERIES_ID = 'GNPDEF';

// CSV 是兩欄：observation_date,GNPDEF；季資料的日期落在該季第一天（01-01/04-01/07-01/10-01）。日期不是季首日的列
// 拋錯而不是猜——FRED 同一個序列代碼不會改頻率，真的出現就是格式變了。表頭、格式不對的列和空結果由 parseFredCsv 丟錯。
const assertQuarterStart = (date: string) => {
  if (!['01', '04', '07', '10'].includes(date.slice(5, 7)) || date.slice(8) !== '01') {
    throw new Error(`FRED ${FRED_SERIES_ID} 出現非季首日的日期「${date}」，序列頻率可能已變更。`);
  }
};

export const parseQuarterlyUsGnpDeflator = (csv: string): QuarterlyUsGnpDeflatorPoint[] =>
  parseFredCsv(csv, FRED_SERIES_ID, assertQuarterStart).map(([date, indexValue]) => ({
    year: Number(date.slice(0, 4)),
    quarter: (Number(date.slice(5, 7)) - 1) / 3 + 1,
    indexValue,
  }));
