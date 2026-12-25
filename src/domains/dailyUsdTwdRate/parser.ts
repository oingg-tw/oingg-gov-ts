import { cbcDayRow, type CbcApiResponse } from '@/adapters/cbc';
import type { DailyUsdTwdRatePoint } from '@/domains/dailyUsdTwdRate/types';
import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber, parseYmdDate } from '@/shared/parseSourceValue';

// 三個欄位在 data.structure 裡的顯示名稱（2026-09-21 用真實回應核對過）。同一份表還有「收盤價日平均」
// （日資料裡整份全是 "-"）跟「遠期信用狀融通利率」兩欄，不取。用名稱比對找欄位索引，不寫死位置。
const COLUMN_NAMES = {
  bankBuyingRate: 'Spot exchange rates of the N.T. dollar against the U.S. dollar-Bank-customer rates-Buying',
  bankSellingRate: 'Spot exchange rates of the N.T. dollar against the U.S. dollar-Bank-customer rates-Selling',
  interbankClosingRate: 'Spot exchange rates of the N.T. dollar against the U.S. dollar-Interbank closing rate',
} as const;

// data.dataSets 每一列是 [期間字串 YYYYMMDD, 五個欄位的字串數值或 "-"]。
export const parseDailyUsdTwdRate = (raw: CbcApiResponse): DailyUsdTwdRatePoint[] => {
  const tableKey = Object.keys(raw.data?.structure ?? {})[0];
  const columns = tableKey ? raw.data.structure[tableKey] : undefined;
  if (!columns) {
    throw new Error('CBC EG51D01en 回應缺少 data.structure，格式可能已變更。');
  }

  const indexOf = (name: string): number => {
    const idx = columns.findIndex((col) => col.data === name);
    if (idx === -1) {
      throw new Error(`CBC EG51D01en 回應的 data.structure 找不到欄位「${name}」，格式可能已變更。`);
    }
    return idx + 1; // +1：row[0] 是期間字串
  };
  const buyingIdx = indexOf(COLUMN_NAMES.bankBuyingRate);
  const sellingIdx = indexOf(COLUMN_NAMES.bankSellingRate);
  const closingIdx = indexOf(COLUMN_NAMES.interbankClosingRate);

  const rows = raw.data?.dataSets;
  if (!Array.isArray(rows)) {
    throw new Error('CBC EG51D01en 回應缺少 data.dataSets，格式可能已變更。');
  }

  const points: DailyUsdTwdRatePoint[] = [];
  for (const sourceRow of rows) {
    const { row, period, year, month, day } = cbcDayRow(sourceRow, 'EG51D01en');

    const num = (idx: number) => parseSourceNumber(row[idx], ['-'], `CBC EG51D01en ${period} 第 ${idx} 欄`);
    const bankBuyingRate = num(buyingIdx);
    const bankSellingRate = num(sellingIdx);
    const interbankClosingRate = num(closingIdx);
    if (bankBuyingRate === null && bankSellingRate === null && interbankClosingRate === null) continue; // 三欄全缺才跳過

    points.push({
      tradeDate: new Date(Date.UTC(year, month - 1, day)),
      bankBuyingRate,
      bankSellingRate,
      interbankClosingRate,
    });
  }

  return points;
};

export interface UsdTwdClosing {
  tradeDate: Date;
  interbankClosingRate: number;
}

// 央行每日更新的收盤匯率檔。2026-12-26 用真實檔案核對過：兩欄，2008-01-02 起由舊到新，沒有缺值。
export const parseUsdTwdClosingFile = (csv: string): UsdTwdClosing[] => {
  const [head, ...rows] = parseCsv(csv);
  if (head?.join(',') !== '日期,NTD/USD' || rows.length === 0) throw new Error('央行每日收盤匯率檔的表頭跟預期不符或沒有資料，格式可能已變更。');
  return rows.map(([date, rate]) => {
    const tradeDate = parseYmdDate(date, '央行每日收盤匯率 日期');
    if (!tradeDate) throw new Error('央行每日收盤匯率有一列沒有日期，格式可能已變更。');
    return { tradeDate, interbankClosingRate: parseSourceNumber(rate, [], `央行每日收盤匯率 ${date}`)! };
  });
};

/**
 * 統計資料庫（EG51D01en）為主，每日檔只補比它新的交易日；銀行買賣匯先是 null，統計資料庫下個月補到時會覆寫。
 * 兩邊都有的最近一個交易日，收盤價要相同才補：不同代表其中一邊的欄位或單位變了。更早的日子不比，有 3 天本來就不同
 * （2008-09-05、2013-08-22、2021-12-15），以統計資料庫為準。
 */
export const addNewerClosings = (points: DailyUsdTwdRatePoint[], closings: UsdTwdClosing[]): DailyUsdTwdRatePoint[] => {
  const fileRates = new Map(closings.map((c) => [c.tradeDate.getTime(), c.interbankClosingRate]));
  const latestDay = Math.max(...points.map((p) => p.tradeDate.getTime()));
  const overlap = points
    .filter((p) => p.interbankClosingRate !== null && fileRates.has(p.tradeDate.getTime()))
    .reduce<DailyUsdTwdRatePoint | undefined>((a, b) => (a && a.tradeDate > b.tradeDate ? a : b), undefined);
  if (!overlap || fileRates.get(overlap.tradeDate.getTime()) !== overlap.interbankClosingRate) {
    throw new Error(`央行每日收盤匯率檔跟統計資料庫在 ${overlap?.tradeDate.toISOString().slice(0, 10) ?? '（沒有重疊的日子）'} 對不上，不補新的交易日。`);
  }
  const newer = closings
    .filter((c) => c.tradeDate.getTime() > latestDay)
    .map((c) => ({ ...c, bankBuyingRate: null, bankSellingRate: null }));
  return [...points, ...newer];
};
