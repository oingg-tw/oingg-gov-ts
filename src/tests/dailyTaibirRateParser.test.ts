import { describe, it, expect } from 'vitest';
import { assertFresh, parseDailyTaibirRate } from '@/domains/dailyTaibirRate/parser';

// 2026-12-26 真實檔案的列
const HEADER = '資料日期,10天期(比率),20天期(比率),30天期,60天期,90天期,120天期,150天期,180天期,365天期';
const ROW = '20261224,2.0353,2.0537,2.0917,2.1690,2.2197,2.2707,2.3407,2.4237,2.5477';
const tradeDate = new Date('2026-12-24T00:00:00Z');

describe('parseDailyTaibirRate', () => {
  it('turns one day into nine terms', () => {
    const points = parseDailyTaibirRate(`${HEADER}\r\n${ROW}\r\n`, 'primary');
    expect(points.map((p) => p.termDays)).toEqual([10, 20, 30, 60, 90, 120, 150, 180, 365]);
    expect(points[4]).toEqual({ tradeDate, marketType: 'primary', termDays: 90, ratePercent: 2.2197 });
  });
  it('rejects changed terms, short rows and missing rates', () => {
    expect(() => parseDailyTaibirRate(`${HEADER.replace('365天期', '270天期')}\n${ROW}`, 'secondary')).toThrow('表頭');
    expect(() => parseDailyTaibirRate(`${HEADER}\n20261224,2.0353`, 'secondary')).toThrow('看不懂');
    expect(() => parseDailyTaibirRate(`${HEADER}\n${ROW.replace('2.5477', '-')}`, 'secondary')).toThrow('無法解析的數字');
  });
  it('fails when the source stopped updating, but not over a long holiday', () => {
    const points = parseDailyTaibirRate(`${HEADER}\n${ROW}`, 'primary');
    expect(() => assertFresh(points, new Date('2027-01-07T03:01:00Z'))).not.toThrow();
    expect(() => assertFresh(points, new Date('2027-01-08T03:01:00Z'))).toThrow('2026-12-24');
  });
});
