import { describe, it, expect } from 'vitest';
import { parseDailyUsTreasuryYield10y } from '@/domains/dailyUsTreasuryYield10y/parser';
import { parseDailyWtiCrudeOilPrice } from '@/domains/dailyWtiCrudeOilPrice/parser';
import { parseMonthlyEffectiveExchangeRate, parseMonthlyUsdExchangeRate } from '@/domains/monthlyExchangeRate/parser';
import { parseMonthlyExportOrder } from '@/domains/monthlyExportOrder/parser';
import { parseMonthlyPurchasingManagersIndex } from '@/domains/monthlyPurchasingManagersIndex/parser';

// 都是 2026-12-22 真實檔案的列
describe('parseMonthlyPurchasingManagersIndex', () => {
  it('reads PMI and leaves NMI null before it starts', () => {
    expect(parseMonthlyPurchasingManagersIndex('Date,PMI,NMI\r\n201207,47.1,-\r\n202611,58.6,55.3\r\n')).toEqual([
      { year: 2012, month: 7, manufacturingPmi: 47.1, nonManufacturingNmi: null },
      { year: 2026, month: 11, manufacturingPmi: 58.6, nonManufacturingNmi: 55.3 },
    ]);
  });
  it('rejects a missing PMI, a bad month and changed headers', () => {
    expect(() => parseMonthlyPurchasingManagersIndex('Date,PMI,NMI\n201207,-,-')).toThrow('PMI');
    expect(() => parseMonthlyPurchasingManagersIndex('Date,PMI,NMI\n201213,47.1,-')).toThrow('年月');
    expect(() => parseMonthlyPurchasingManagersIndex('Date,NMI,PMI\n201207,47.1,-')).toThrow('表頭');
  });
});

describe('parseMonthlyExportOrder', () => {
  const HEADER = '統計項目,資料期(民國年),統計值(美元),計量單位(美元),統計值(新台幣),計量單位(新台幣)';
  it('converts ROC years and hundred-million NTD to million NTD', () => {
    expect(parseMonthlyExportOrder(`${HEADER}\n外銷訂單金額,07301,2627,百萬美元,1056,新臺幣億元\n外銷訂單金額,11511,130976,百萬美元,43066,新臺幣億元`)).toEqual([
      { year: 1984, month: 1, amountMillionUsd: 2627, amountMillionNtd: 105600 },
      { year: 2026, month: 11, amountMillionUsd: 130976, amountMillionNtd: 4306600 },
    ]);
  });
  it('rejects a changed unit', () => {
    expect(() => parseMonthlyExportOrder(`${HEADER}\n外銷訂單金額,07301,2627,千美元,1056,新臺幣億元`)).toThrow('單位');
  });
});

describe('BIS exchange rates', () => {
  const EER = 'FREQ,EER_TYPE,EER_BASKET,REF_AREA,UNIT_MEASURE,TIME_FORMAT,COLLECTION,TITLE_TS,TIME_PERIOD,OBS_VALUE,OBS_STATUS,OBS_CONF,OBS_PRE_BREAK';
  const XRU = 'FREQ,REF_AREA,CURRENCY,COLLECTION,UNIT_MULT,DECIMALS,AVAILABILITY,TITLE,TIME_PERIOD,OBS_VALUE,OBS_STATUS,OBS_PRE_BREAK,OBS_CONF';
  it('reads the real broad index and refuses the nominal one', () => {
    const row = (type: string) => `${EER}\nM,${type},B,TW,882,,A,Chinese Taipei - Real - Broad (64 economies),1994-01,134.1,A,F,`;
    expect(parseMonthlyEffectiveExchangeRate(row('R'))).toEqual([{ year: 1994, month: 1, realBroadIndex: 134.1 }]);
    expect(() => parseMonthlyEffectiveExchangeRate(row('N'))).toThrow('實質');
  });
  it('reads units per USD and refuses scaled or non-monthly rows', () => {
    const row = (mult: string, period = '2026-11') =>
      `${XRU}\nM,JP,JPY,A,${mult},6,A, Exchange rates against USD Japan - Yen - Monthly - Average of observations through period,${period},159.005075,A,,F`;
    expect(parseMonthlyUsdExchangeRate(row('0'))).toEqual([{ year: 2026, month: 11, currencyCode: 'JPY', avgUnitsPerUsd: 159.005075 }]);
    expect(() => parseMonthlyUsdExchangeRate(row('3'))).toThrow('倍數');
    expect(() => parseMonthlyUsdExchangeRate(row('0', '2026-Q4'))).toThrow('月份');
  });
});

describe('parseDailyUsTreasuryYield10y', () => {
  it('finds the 10-year column by name and skips a closed-market blank row', () => {
    const csv = 'Date,"1 Mo","1.5 Month","10 Yr","30 Yr"\n12/21/2026,4.31,4.38,5.02,5.41\n10/11/2010,,,,\n01/02/1990,,,7.94,8.00';
    expect(parseDailyUsTreasuryYield10y(csv)).toEqual([
      { tradeDate: new Date('2026-12-21'), yieldRatePercent: 5.02 },
      { tradeDate: new Date('1990-01-02'), yieldRatePercent: 7.94 },
    ]);
  });
  it('rejects a trading day without a 10-year yield, and a file without the column', () => {
    expect(() => parseDailyUsTreasuryYield10y('Date,"1 Mo","10 Yr"\n12/21/2026,4.31,')).toThrow('10 年期');
    expect(() => parseDailyUsTreasuryYield10y('Date,"1 Mo"\n12/21/2026,4.31')).toThrow('表頭');
  });
});

describe('parseDailyWtiCrudeOilPrice', () => {
  const page = (...weeks: [string, string[]][]) =>
    `<title>Cushing, OK WTI Spot Price FOB  (Dollars per Barrel)</title>${weeks
      .map(([label, days]) => ` <tr>\n <td class='B6'>&nbsp;&nbsp;${label}</td>\n${days.map((d) => ` <td class='B3'>${d}</td>\n`).join('')} </tr>\n`)
      .join('')}`;
  it('dates each weekday, across a year end, with holidays blank and the negative price kept', () => {
    const rows = parseDailyWtiCrudeOilPrice(
      page(['1985 Dec-30 to Jan- 3', ['', '', '', '25.56', '26.00']], ['2020 Apr-20 to Apr-24', ['-36.98', '8.91', '13.64', '15.06', '15.99']])
    );
    expect(rows).toHaveLength(7);
    expect(rows[0]).toEqual({ tradeDate: new Date('1986-01-02'), priceUsdPerBarrel: 25.56 });
    expect(rows[2]).toEqual({ tradeDate: new Date('2020-04-20'), priceUsdPerBarrel: -36.98 });
  });
  it('rejects a week that is not Monday to Friday, a short row and another series', () => {
    expect(() => parseDailyWtiCrudeOilPrice(page(['2020 Apr-21 to Apr-25', ['1', '1', '1', '1', '1']]))).toThrow('週別');
    expect(() => parseDailyWtiCrudeOilPrice(page(['2020 Apr-20 to Apr-24', ['1', '1', '1', '1']]))).toThrow('五天');
    expect(() => parseDailyWtiCrudeOilPrice('<title>Europe Brent Spot Price FOB</title>')).toThrow('西德州');
  });
});
