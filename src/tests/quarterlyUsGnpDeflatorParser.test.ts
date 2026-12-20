import { describe, it, expect } from 'vitest';
import { parseQuarterlyUsGnpDeflator } from '@/domains/quarterlyUsGnpDeflator/parser';

const TITLE = 'Table 1.1.9. Implicit Price Deflators for Gross Domestic Product';
const SUB_TITLE = '[Index numbers, 2017=100] Seasonally adjusted';

// BEA iTable GetSteps 的回應形狀：JSON 裡 PromtData、Table 各再包一層 JSON 字串。
const beaResponse = (periods: string[], rows: string[][], title = TITLE, subTitle = SUB_TITLE) => {
  const header = [
    ['Line', '', ...periods.map((p) => p.slice(0, 4))],
    ['Line', '', ...periods.map((p) => p.slice(4))],
  ];
  const table = { Title: title, Sub_Title: subTitle, Data_Rows: [...header, ...rows].map((row) => row.map((CV) => ({ CV, IL: '0', CS: 'NormalStyle' }))) };
  return JSON.stringify({ Steps: [{ Number: 3, Prompts: [{ Name: 'TheTable', PromtData: JSON.stringify({ Table: JSON.stringify(table), Chart: '{}' }) }] }] });
};
const PERIODS = ['1947Q1', '1947Q2', '1947Q3'];
const gdp = ['1', 'Gross domestic product', '11.141', '11.299', '11.489'];
const gnp = (...values: string[]) => [['', 'Addendum:', '', '', ''], ['27', 'Gross national product', ...values]];

describe('parseQuarterlyUsGnpDeflator', () => {
  it('reads line 27 (Gross national product) into (year, quarter) points', () => {
    expect(parseQuarterlyUsGnpDeflator(beaResponse(PERIODS, [gdp, ...gnp('11.113', '11.273', '11.464')]))).toEqual([
      { year: 1947, quarter: 1, indexValue: 11.113 },
      { year: 1947, quarter: 2, indexValue: 11.273 },
      { year: 1947, quarter: 3, indexValue: 11.464 },
    ]);
  });

  // 初估那個月 BEA 有 GDP 沒有 GNP，最新一季是 ---
  it('leaves out the latest quarters while BEA shows --- for them', () => {
    const points = parseQuarterlyUsGnpDeflator(beaResponse(PERIODS, [gdp, ...gnp('11.113', '---', '---')]));
    expect(points).toEqual([{ year: 1947, quarter: 1, indexValue: 11.113 }]);
  });

  // 每次都整批重建，中間缺一季若算成功，表就少一季
  it('throws when a quarter in the middle is missing', () => {
    expect(() => parseQuarterlyUsGnpDeflator(beaResponse(PERIODS, [gdp, ...gnp('11.113', '---', '11.464')]))).toThrow(/中間缺值/);
  });

  it('throws when the table title or base year changes', () => {
    expect(() => parseQuarterlyUsGnpDeflator(beaResponse(PERIODS, [gdp, ...gnp('1', '2', '3')], 'Table 1.1.4. Price Indexes'))).toThrow(/表頭不符/);
    expect(() => parseQuarterlyUsGnpDeflator(beaResponse(PERIODS, [gdp, ...gnp('1', '2', '3')], TITLE, '[Index numbers, 2022=100]'))).toThrow(/表頭不符/);
  });

  it('throws when line 27 is no longer Gross national product', () => {
    expect(() => parseQuarterlyUsGnpDeflator(beaResponse(PERIODS, [gdp, ['27', 'Gross national income', '1', '2', '3']]))).toThrow(/行號可能已變更/);
    expect(() => parseQuarterlyUsGnpDeflator(beaResponse(PERIODS, [gdp]))).toThrow(/行號可能已變更/);
  });

  it('throws when the quarters do not run from 1947Q1 without gaps', () => {
    expect(() => parseQuarterlyUsGnpDeflator(beaResponse(['1948Q1', '1948Q2', '1948Q3'], [gdp, ...gnp('1', '2', '3')]))).toThrow(/預期 1947Q1/);
    expect(() => parseQuarterlyUsGnpDeflator(beaResponse(['1947Q1', '1947Q3', '1947Q4'], [gdp, ...gnp('1', '2', '3')]))).toThrow(/預期 1947Q2/);
  });

  it('throws on a value it cannot read instead of skipping it', () => {
    expect(() => parseQuarterlyUsGnpDeflator(beaResponse(PERIODS, [gdp, ...gnp('11.113', '(NA)', '11.464')]))).toThrow(/無法解析的數字/);
  });

  it('throws when the response has no table or no quarters', () => {
    expect(() => parseQuarterlyUsGnpDeflator(JSON.stringify({ Steps: [{ Number: 1, Prompts: [] }] }))).toThrow(/TheTable/);
    expect(() => parseQuarterlyUsGnpDeflator(beaResponse(PERIODS, [gdp, ...gnp('---', '---', '---')]))).toThrow(/沒有解析出任何季別/);
  });
});
