import { describe, it, expect } from 'vitest';
import { parseMonthlyTradeValue } from '@/domains/monthlyTradeValue/parser';

// 欄位結構照 2026-12-26 的真實檔案：每個流向是 總計、21 類（後面接它的章）、其他。每類幾章也照真的。
const SECTION_SIZES = [5, 9, 1, 9, 3, 11, 2, 3, 3, 3, 14, 4, 3, 1, 11, 2, 4, 3, 1, 3, 1];
const NUMBERS = '一 二 三 四 五 六 七 八 九 十 十一 十二 十三 十四 十五 十六 十七 十八 十九 二十 二十一'.split(' ');
const fullWidth = (n: number) => String(n).padStart(2, '0').replace(/\d/g, (d) => '０１２３４５６７８９'[Number(d)]!);
const chapters = Array.from({ length: 97 }, (_, i) => i + 1).filter((n) => n !== 77);
const names: string[] = ['總計'];
const values: string[] = [String(96 * 10 + 7)];
let next = 0;
SECTION_SIZES.forEach((size, i) => {
  names.push(`第${NUMBERS[i]}類　名稱${i + 1}`);
  values.push(String(size * 10));
  for (const n of chapters.slice(next, next + size)) {
    names.push(`${fullWidth(n)}、章${n}`);
    values.push('10');
  }
  next += size;
});
names.push('其他');
values.push('7');
const HEAD = ['幣別', ...['出口', '進口'].flatMap((flow) => names.map((n) => `按美元計算(千美元)/ ${flow}/ ${n}`))];
const file = (rows: string[][], head = HEAD) => [head, ...rows].map((r) => r.map((c) => `"${c}"`).join(',')).join('\r\n');
const month = (label: string, change: Record<number, string> = {}) => [label, ...[...values, ...values].map((v, i) => change[i] ?? v)];

describe('parseMonthlyTradeValue', () => {
  it('reads both flows at every level and skips yearly rows', () => {
    const points = parseMonthlyTradeValue(file([month('90年'), month('90年 1月'), month('115年 (1~11月)'), month('115年 11月')]));
    expect(points).toHaveLength(2 * 2 * 119);
    const base = { year: 2026, month: 11, tradeFlow: 'import' };
    expect(points).toContainEqual({ ...base, commodityLevel: 'total', commodityCode: 'total', commodityName: '總計', amountThousandUsd: 967 });
    expect(points).toContainEqual({ ...base, commodityLevel: 'section', commodityCode: '21', commodityName: '名稱21', amountThousandUsd: 10 });
    expect(points).toContainEqual({ ...base, commodityLevel: 'chapter', commodityCode: '97', commodityName: '章97', amountThousandUsd: 10 });
    expect(points.some((p) => p.commodityLevel === 'chapter' && p.commodityCode === '77')).toBe(false);
  });
  it('accepts rounding differences and reads "－" as zero', () => {
    // 第一章少 1 是四捨五入；第三類只有一章，類和章都是「－」時總計少 10
    expect(parseMonthlyTradeValue(file([month('90年 1月', { 2: '9' })]))).toHaveLength(238);
    const third = names.findIndex((n) => n.startsWith('第三類'));
    const points = parseMonthlyTradeValue(file([month('90年 1月', { 0: '957', [third]: '－', [third + 1]: '－' })]));
    expect(points.find((p) => p.commodityLevel === 'section' && p.commodityCode === '03')?.amountThousandUsd).toBe(0);
  });
  it('rejects totals that do not add up', () => {
    expect(() => parseMonthlyTradeValue(file([month('90年 1月', { 0: '2000' })]))).toThrow('各類加總不等於總計');
    expect(() => parseMonthlyTradeValue(file([month('90年 1月', { 2: '100' })]))).toThrow('第 01 類：各章加總不等於類');
  });
  it('rejects changed columns and unreadable rows', () => {
    expect(() => parseMonthlyTradeValue(file([], HEAD.slice(0, -2)))).toThrow('分類可能已改版');
    expect(() => parseMonthlyTradeValue(file([], HEAD.map((h) => h.replace('千美元', '百萬美元'))))).toThrow('欄名看不懂');
    expect(() => parseMonthlyTradeValue(file([month('90年 第1季')]))).toThrow('看不懂');
    expect(() => parseMonthlyTradeValue(file([month('90年 1月', { 5: 'N/A' })]))).toThrow('無法解析的數字');
  });
});
