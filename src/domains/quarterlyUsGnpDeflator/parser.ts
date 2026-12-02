import type { QuarterlyUsGnpDeflatorPoint } from '@/domains/quarterlyUsGnpDeflator/types';
import { parseSourceNumber } from '@/shared/parseSourceValue';

export const FRED_SERIES_ID = 'GNPDEF';

// CSV 是兩欄：observation_date,GNPDEF；季資料的日期落在該季第一天（01-01/04-01/07-01/10-01）。用表頭
// 驗證序列代碼沒被換掉，日期不是季首日的列拋錯而不是猜——FRED 同一個序列代碼不會改頻率，真的出現就是
// 格式變了。缺值標記 "." 跳過。
export const parseQuarterlyUsGnpDeflator = (csv: string): QuarterlyUsGnpDeflatorPoint[] => {
  const lines = csv.replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim() !== '');
  const header = lines[0];
  if (header !== `observation_date,${FRED_SERIES_ID}`) {
    throw new Error(`FRED ${FRED_SERIES_ID} CSV 表頭不符（收到「${header}」），格式可能已變更。`);
  }

  // 每次匯入都整批刪除重建，所以格式不對的列和空結果都要丟錯：安靜跳過的話，被截斷或只有表頭的檔會把表寫空。
  const points: QuarterlyUsGnpDeflatorPoint[] = [];
  for (const line of lines.slice(1)) {
    const [date, rawValue, ...extra] = line.split(',');
    const match = date?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match || rawValue === undefined || extra.length > 0) {
      throw new Error(`FRED ${FRED_SERIES_ID} 有一列格式不對（「${line}」），檔案可能被截斷或格式已變更。`);
    }
    const month = Number(match[2]);
    if (![1, 4, 7, 10].includes(month) || match[3] !== '01') {
      throw new Error(`FRED ${FRED_SERIES_ID} 出現非季首日的日期「${date}」，序列頻率可能已變更。`);
    }

    const indexValue = parseSourceNumber(rawValue, ['.'], `FRED ${FRED_SERIES_ID} ${date}`);
    if (indexValue === null) continue; // "." 是 FRED 的缺值標記

    points.push({ year: Number(match[1]), quarter: (month - 1) / 3 + 1, indexValue });
  }

  if (points.length === 0) {
    throw new Error(`FRED ${FRED_SERIES_ID} 沒有解析出任何觀測值，來源可能回了空結果。`);
  }
  return points;
};
