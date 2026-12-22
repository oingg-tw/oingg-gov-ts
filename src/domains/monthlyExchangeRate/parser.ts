import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

export interface MonthlyEffectiveExchangeRatePoint {
  year: number; // 西元年
  month: number; // 1-12
  realBroadIndex: number; // 實質有效匯率指數，64 個經濟體；上升＝新台幣相對升值
}

export interface MonthlyUsdExchangeRatePoint {
  year: number;
  month: number;
  currencyCode: string; // ISO 4217
  avgUnitsPerUsd: number; // 一美元兌多少該貨幣，月平均
}

// BIS 的 SDMX CSV：照欄名取值，欄序和多出來的欄不影響。只收每月、實際值（OBS_STATUS A）。
const parseBisCsv = (csv: string, name: string) => {
  const [head = [], ...rows] = parseCsv(csv);
  return rows.map((row) => {
    const get = (column: string) => row[head.indexOf(column)];
    const period = get('TIME_PERIOD') ?? '';
    const [, year, month] = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(period) ?? [];
    if (!year || get('FREQ') !== 'M') throw new Error(`BIS ${name}：無法解析的月份「${period}」，來源格式可能已變更。`);
    return { get, year: Number(year), month: Number(month), value: parseSourceNumber(get('OBS_VALUE'), [], `BIS ${name} ${period}`)! };
  });
};

export const parseMonthlyEffectiveExchangeRate = (csv: string): MonthlyEffectiveExchangeRatePoint[] =>
  parseBisCsv(csv, '新台幣實質有效匯率').map(({ get, year, month, value }) => {
    if (get('REF_AREA') !== 'TW' || get('EER_TYPE') !== 'R' || get('EER_BASKET') !== 'B') throw new Error('BIS 有效匯率回傳的不是新台幣實質廣義指數。');
    return { year, month, realBroadIndex: value };
  });

export const parseMonthlyUsdExchangeRate = (csv: string): MonthlyUsdExchangeRatePoint[] =>
  parseBisCsv(csv, '對美元匯率').map(({ get, year, month, value }) => {
    const currencyCode = get('CURRENCY') ?? '';
    // UNIT_MULT 0：沒有放大倍數；COLLECTION A：期間平均
    if (!/^[A-Z]{3}$/.test(currencyCode) || get('UNIT_MULT') !== '0' || get('COLLECTION') !== 'A') throw new Error('BIS 對美元匯率的幣別、倍數或取值方式跟預期不符。');
    return { year, month, currencyCode, avgUnitsPerUsd: value };
  });
