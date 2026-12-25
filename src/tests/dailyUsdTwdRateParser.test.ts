import { describe, it, expect } from 'vitest';
import { addNewerClosings, parseDailyUsdTwdRate, parseUsdTwdClosingFile } from '@/domains/dailyUsdTwdRate/parser';
import type { CbcApiResponse } from '@/adapters/cbc';

const BUY = 'Spot exchange rates of the N.T. dollar against the U.S. dollar-Bank-customer rates-Buying';
const SELL = 'Spot exchange rates of the N.T. dollar against the U.S. dollar-Bank-customer rates-Selling';
const CLOSE = 'Spot exchange rates of the N.T. dollar against the U.S. dollar-Interbank closing rate';

// 欄位順序刻意跟真實回應不同（收盤價放最前、多一個無關欄），parser 用名稱比對才不會抓錯。
const buildResponse = (dataSets: unknown[]): CbcApiResponse => ({
  meta: {},
  data: {
    structure: { Table1: [{ data: CLOSE }, { data: 'Interest rates on accommodations for usance L/C (per annum) %' }, { data: BUY }, { data: SELL }] },
    dataSets,
  },
});

describe('parseDailyUsdTwdRate', () => {
  it('parses a row, mapping columns by name', () => {
    const points = parseDailyUsdTwdRate(buildResponse([['20260731', '32.292', '7.50', '32.26', '32.36']]));
    expect(points).toEqual([
      { tradeDate: new Date(Date.UTC(2026, 6, 31)), bankBuyingRate: 32.26, bankSellingRate: 32.36, interbankClosingRate: 32.292 },
    ]);
  });

  it('keeps the row with a null closing rate when only that column is "-"', () => {
    const [point] = parseDailyUsdTwdRate(buildResponse([['20260731', '-', '7.50', '32.26', '32.36']]));
    expect(point).toMatchObject({ interbankClosingRate: null, bankBuyingRate: 32.26 });
  });

  it('skips the row when all three rates are "-"', () => {
    const points = parseDailyUsdTwdRate(buildResponse([['20260731', '-', '7.50', '-', '-']]));
    expect(points).toEqual([]);
  });

  it('throws on a period that is not YYYYMMDD', () => {
    expect(() => parseDailyUsdTwdRate(buildResponse([['2026M07', '32.292', '7.50', '32.26', '32.36']]))).toThrow(/期間看不懂/);
  });

  it('throws when a required column cannot be found by name', () => {
    const raw: CbcApiResponse = { meta: {}, data: { structure: { Table1: [{ data: BUY }, { data: SELL }] }, dataSets: [] } };
    expect(() => parseDailyUsdTwdRate(raw)).toThrow(/Interbank closing rate/);
  });

  it('throws when data.dataSets is missing', () => {
    const raw = { meta: {}, data: { structure: { Table1: [{ data: BUY }, { data: SELL }, { data: CLOSE }] } } } as unknown as CbcApiResponse;
    expect(() => parseDailyUsdTwdRate(raw)).toThrow(/data\.dataSets/);
  });
});

// 2026-12-26 真實檔案的列（10-30 兩邊都有）
describe('daily closing file', () => {
  const day = (iso: string) => new Date(`${iso}T00:00:00Z`);
  const point = (iso: string, interbankClosingRate: number | null) => ({ tradeDate: day(iso), bankBuyingRate: 32, bankSellingRate: 33, interbankClosingRate });

  it('reads the file and rejects a changed header, date or value', () => {
    expect(parseUsdTwdClosingFile('日期,NTD/USD\r\n20080102,32.443\r\n20261224,33.043\r\n')).toEqual([
      { tradeDate: day('2008-01-02'), interbankClosingRate: 32.443 },
      { tradeDate: day('2026-12-24'), interbankClosingRate: 33.043 },
    ]);
    expect(() => parseUsdTwdClosingFile('日期,USD/NTD\n20261224,33.043')).toThrow('表頭');
    expect(() => parseUsdTwdClosingFile('日期,NTD/USD\n2026/12/24,33.043')).toThrow('日期');
    expect(() => parseUsdTwdClosingFile('日期,NTD/USD\n20261224,-')).toThrow('無法解析的數字');
  });
  it('adds only days newer than the database, without bank rates', () => {
    const closings = [{ tradeDate: day('2026-10-29'), interbankClosingRate: 1 }, { tradeDate: day('2026-10-30'), interbankClosingRate: 32.5 }, { tradeDate: day('2026-11-02'), interbankClosingRate: 32.6 }];
    expect(addNewerClosings([point('2026-10-29', 32.4), point('2026-10-30', 32.5)], closings)).toEqual([
      point('2026-10-29', 32.4),
      point('2026-10-30', 32.5),
      { tradeDate: day('2026-11-02'), bankBuyingRate: null, bankSellingRate: null, interbankClosingRate: 32.6 },
    ]);
  });
  it('refuses to add anything when the latest shared day differs or is missing', () => {
    const closings = [{ tradeDate: day('2026-10-30'), interbankClosingRate: 0.0308 }, { tradeDate: day('2026-11-02'), interbankClosingRate: 0.0307 }];
    expect(() => addNewerClosings([point('2026-10-30', 32.5)], closings)).toThrow('2026-10-30');
    expect(() => addNewerClosings([point('2026-10-30', null)], closings)).toThrow('沒有重疊');
  });
});
