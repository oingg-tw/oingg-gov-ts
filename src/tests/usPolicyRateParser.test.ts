import { describe, it, expect } from 'vitest';
import { parseUsPolicyRate } from '@/domains/usPolicyRate/parser';

const legacy = (rows: string) => `observation_date,DFEDTAR\n${rows}`;
const upper = (rows: string) => `observation_date,DFEDTARU\n${rows}`;
const lower = (rows: string) => `observation_date,DFEDTARL\n${rows}`;
// 三個序列都不能是空的（空的會丟錯），測別的行為時用這些最小的真實值補上
const LEGACY_END = legacy('2008-12-15,1.0000\n');
const RANGE_START = [upper('2008-12-16,0.25\n'), lower('2008-12-16,0.00\n')] as const;

describe('parseUsPolicyRate', () => {
  it('collapses daily held-constant values into one row per change', () => {
    const points = parseUsPolicyRate(legacy('1982-09-27,10.2500\n1982-09-28,10.2500\n1982-09-29,10.0000\n'), ...RANGE_START);
    expect(points.map((p) => [p.effectiveDate.toISOString().slice(0, 10), p.targetUpper])).toEqual([
      ['1982-09-27', 10.25],
      ['1982-09-29', 10.0],
      ['2008-12-16', 0.25],
    ]);
  });

  it('stores the single-target era with upper equal to lower', () => {
    const [point] = parseUsPolicyRate(LEGACY_END, ...RANGE_START);
    expect(point).toMatchObject({ targetUpper: 1, targetLower: 1 });
  });

  it('stitches the 2008 boundary in date order', () => {
    const points = parseUsPolicyRate(
      LEGACY_END,
      upper('2008-12-16,0.25\n2008-12-17,0.25\n'),
      lower('2008-12-16,0.00\n2008-12-17,0.00\n')
    );
    expect(points.map((p) => p.effectiveDate.toISOString().slice(0, 10))).toEqual(['2008-12-15', '2008-12-16']);
    expect(points[1]).toMatchObject({ targetUpper: 0.25, targetLower: 0 });
  });

  it('treats a change in only one side of the range as a change', () => {
    const points = parseUsPolicyRate(
      LEGACY_END,
      upper('2026-01-01,4.00\n2026-01-02,4.00\n'),
      lower('2026-01-01,3.75\n2026-01-02,3.50\n')
    );
    expect(points).toHaveLength(3);
    expect(points[2]).toMatchObject({ targetUpper: 4, targetLower: 3.5 });
  });

  it('skips a day where only one side of the range is present', () => {
    const points = parseUsPolicyRate(LEGACY_END, upper('2026-01-01,4.00\n2026-01-02,4.25\n'), lower('2026-01-01,3.75\n'));
    expect(points.map((p) => p.effectiveDate.toISOString().slice(0, 10))).toEqual(['2008-12-15', '2026-01-01']);
  });

  it("skips FRED's missing-value marker", () => {
    const points = parseUsPolicyRate(legacy('1982-09-27,.\n1982-09-28,10.2500\n'), ...RANGE_START);
    expect(points.map((p) => p.effectiveDate.toISOString().slice(0, 10))).toEqual(['1982-09-28', '2008-12-16']);
  });

  it('throws when a series header changes (series renamed or replaced)', () => {
    expect(() => parseUsPolicyRate('observation_date,FEDFUNDS\n2026-01-01,4.0\n', ...RANGE_START)).toThrow(/DFEDTAR/);
  });

  // 每次都整批刪除重建，某個序列回空或被截斷若算成功，那一段歷史就會被刪掉
  it('throws when any series has no observations instead of dropping that era', () => {
    expect(() => parseUsPolicyRate(LEGACY_END, upper(''), RANGE_START[1])).toThrow(/DFEDTARU 沒有解析出任何觀測值/);
    expect(() => parseUsPolicyRate(legacy('2008-12-15,.\n'), ...RANGE_START)).toThrow(/DFEDTAR 沒有解析出任何觀測值/);
  });

  it('throws on a malformed line (truncated download) instead of skipping it', () => {
    expect(() => parseUsPolicyRate(legacy('2008-12-14,1.0000\n2008-12-1'), ...RANGE_START)).toThrow(/DFEDTAR 有一列格式不對/);
    expect(() => parseUsPolicyRate(LEGACY_END, upper('2008-12-16,0.25,x\n'), RANGE_START[1])).toThrow(/DFEDTARU 有一列格式不對/);
  });
});
