import { describe, it, expect } from 'vitest';
import { parseFundDistribution } from '@/domains/fundDistribution/parser';

const HEADER = '基金類型,基金統編,基金名稱,配息幣別,配息基準日,除息日,收益分配發放日,每單位分派金額';
const ROW = 'AC21,31968075B,玉山新興市場企業債券基金-新臺幣月配息型,TWD,20261030,20261102,20261109,0.0326';

describe('parseFundDistribution', () => {
  it('parses a real row (2026-12-21 live SITCA file), CRLF and BOM-stripped', () => {
    expect(parseFundDistribution(`${HEADER}\r\n${ROW}\r\n`)).toEqual([
      {
        recordDate: new Date(Date.UTC(2026, 9, 30)),
        fundTaxId: '31968075B',
        fundTypeCode: 'AC21',
        fundName: '玉山新興市場企業債券基金-新臺幣月配息型',
        distributionCurrency: 'TWD',
        exDividendDate: new Date(Date.UTC(2026, 10, 2)),
        paymentDate: new Date(Date.UTC(2026, 10, 9)),
        cashDistributionPerUnit: 0.0326,
      },
    ]);
  });

  it('keeps a zero amount as 0 (the live file has 7 such rows)', () => {
    expect(parseFundDistribution(`${HEADER}\n${ROW.replace('0.0326', '0.00000')}`)[0]?.cashDistributionPerUnit).toBe(0);
  });

  it.each([
    ['a changed header', `${HEADER.replace('配息幣別', '幣別')}\n${ROW}`, '表頭'],
    ['a row with 9 columns', `${HEADER}\n${ROW},x`, '9 欄'],
    ['an empty ex-dividend date', `${HEADER}\n${ROW.replace(',20261102,', ',,')}`, '除息日'],
    ['a ROC date', `${HEADER}\n${ROW.replace('20261030', '1151030')}`, '配息基準日'],
    ['an impossible date', `${HEADER}\n${ROW.replace('20261030', '20261131')}`, '配息基準日'],
    ['a non-numeric amount', `${HEADER}\n${ROW.replace('0.0326', '1,000')}`, '欄'],
    ['a text amount', `${HEADER}\n${ROW.replace('0.0326', '未定')}`, '每單位分派金額'],
    ['a negative amount', `${HEADER}\n${ROW.replace('0.0326', '-9999')}`, '負數'],
    ['a currency name instead of a code', `${HEADER}\n${ROW.replace(',TWD,', ',台幣,')}`, '幣別'],
    ['a missing fund tax id', `${HEADER}\n${ROW.replace('31968075B', '')}`, '基金統編'],
    ['the same fund and record date twice', `${HEADER}\n${ROW}\n${ROW}`, '兩列'],
    ['a header with no rows', HEADER, '沒有任何一列'],
  ])('throws on %s instead of skipping or storing null', (_name, csv, message) => {
    expect(() => parseFundDistribution(csv)).toThrow(message);
  });
});
