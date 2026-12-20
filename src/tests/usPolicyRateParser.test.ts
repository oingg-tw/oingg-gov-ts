import { describe, it, expect } from 'vitest';
import { parseOpenMarketPage, parseUsPolicyRate } from '@/domains/usPolicyRate/parser';

// 聯準會 openmarket.htm 的形狀：年份標題 <h4>YYYY</h4>、四欄表格、偶數列 <tr class="alt">。
const table = (year: string, rows: string[][], header = ['Date', 'Increase', 'Decrease', 'Level (%)']) =>
  `<h4>${year}</h4><div class="data-table"><table class="pubtables"><thead><tr>${header.map((h) => `<th class="colhead" scope="col">${h}</th>`).join('')}</tr></thead><tbody>` +
  rows.map((row, i) => `<tr${i % 2 ? ' class="alt"' : ''}>${row.map((c) => `<td class="stub" nowrap="nowrap">${c}</td>`).join('')}</tr>`).join('') +
  '</tbody></table></div>';
const page = (...tables: string[]) => `<html><body><h4 class="borderdash">FOMC's target federal funds rate or range</h4>${tables.join('')}</body></html>`;
const day = (p: { effectiveDate: Date }) => p.effectiveDate.toISOString().slice(0, 10);

describe('parseOpenMarketPage', () => {
  it('reads ranges and single targets, storing a single target as upper = lower', () => {
    const points = parseOpenMarketPage(
      page(table('2008', [['December 16', '...', '75-100', '0-0.25'], ['October 29', '...', '50', '1.00']])),
      'openmarket'
    );
    expect(points.map((p) => [day(p), p.targetLower, p.targetUpper])).toEqual([
      ['2008-12-16', 0, 0.25],
      ['2008-10-29', 1, 1],
    ]);
  });

  it('drops the footnote star after a date', () => {
    const [point] = parseOpenMarketPage(page(table('2020', [['March 4*', '0', '50', '1.00-1.25']])), 'openmarket');
    expect(day(point!)).toBe('2020-03-04');
  });

  it('throws when the page is cut off before </html>', () => {
    expect(() => parseOpenMarketPage(page(table('2026', [['December 10', '25', '0', '4.00-4.25']])).replace('</html>', ''), 'openmarket')).toThrow(/不完整/);
  });

  it('throws when the table header changes', () => {
    expect(() => parseOpenMarketPage(page(table('2026', [['December 10', '25', '0', '4.00-4.25']], ['Date', 'Change', 'Level'])), 'openmarket')).toThrow(/表頭/);
  });

  it('throws on a row it cannot read instead of skipping it', () => {
    expect(() => parseOpenMarketPage(page(table('2026', [['Dec 10', '25', '0', '4.00-4.25']])), 'openmarket')).toThrow(/日期看不懂/);
    expect(() => parseOpenMarketPage(page(table('2026', [['February 30', '25', '0', '4.00-4.25']])), 'openmarket')).toThrow(/日期看不懂/);
    expect(() => parseOpenMarketPage(page(table('2026', [['December 10', '25', '0', '4.00 to 4.25']])), 'openmarket')).toThrow(/無法解析的數字/);
    expect(() => parseOpenMarketPage(page(table('2026', [['December 10', '25', '0', '4.25-4.00']])), 'openmarket')).toThrow(/看不懂/);
    expect(() => parseOpenMarketPage(page(table('2026', [['December 10', '25', '4.00-4.25']])), 'openmarket')).toThrow(/不是四格/);
  });

  it('throws when the page has no rate changes', () => {
    expect(() => parseOpenMarketPage(page(), 'openmarket')).toThrow(/沒有解析出任何調整/);
  });
});

describe('parseUsPolicyRate', () => {
  it('merges the current and archive pages in date order', () => {
    const points = parseUsPolicyRate([
      { html: page(table('2004', [['June 30', '25', '...', '1.25']]), table('2003', [['June 25', '...', '25', '1.00']])), label: 'openmarket' },
      { html: page(table('2002', [['November 6', '...', '50', '1.25']])), label: 'openmarket_archive' },
    ]);
    expect(points.map(day)).toEqual(['2002-11-06', '2003-06-25', '2004-06-30']);
  });

  it('throws when two rows share a date', () => {
    expect(() =>
      parseUsPolicyRate([
        { html: page(table('2002', [['November 6', '...', '50', '1.25']])), label: 'openmarket' },
        { html: page(table('2002', [['November 6', '...', '50', '1.50']])), label: 'openmarket_archive' },
      ])
    ).toThrow(/2002-11-06/);
  });
});
