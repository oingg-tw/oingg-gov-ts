import { describe, it, expect } from 'vitest';
import {
  assertSameTotals,
  parseCreditCardOnlineSpending,
  parseCreditCardSpendingByAge,
  parseCreditCardSpendingByIncome,
} from '@/domains/monthlyCreditCardSpending/parser';

// 欄位照 2026-12-26 的真實檔案
const age = (...rows: string[]) => ['年月,地區,信用卡產業別,年齡層,信用卡交易筆數,信用卡交易金額[新臺幣]', ...rows].join('\r\n');
const income = (...rows: string[]) => ['年月,地區,信用卡產業別,年收入,信用卡交易筆數,信用卡交易金額[新臺幣]', ...rows].join('\r\n');

describe('credit card spending', () => {
  it('maps age and income groups to codes', () => {
    expect(parseCreditCardSpendingByAge(age('201401,臺灣,食,未滿20歲,1,2', '202609,臺灣,其他,75(含)-80歲,3,4')).map((p) => [p.spendingCategory, p.ageGroup])).toEqual([
      ['food', 'age_20_under'],
      ['other', 'age_75_80'],
    ]);
    const groups = ['未達50萬', '50(含)-75萬', '75(含)-100萬', '175(含)-200萬', '200(含)萬以上'];
    expect(parseCreditCardSpendingByIncome(income(...groups.map((g) => `202609,臺灣,百貨,${g},1,1`))).map((p) => p.incomeGroup)).toEqual([
      'income_500k_under',
      'income_500k_750k',
      'income_750k_1000k',
      'income_1750k_2000k',
      'income_2000k_over',
    ]);
  });
  it('reads online spending, amounts above 32 bits included', () => {
    expect(parseCreditCardOnlineSpending('年月,地區,信用卡產業別,信用卡交易筆數,信用卡交易金額[新臺幣]\n202605,臺灣,其他,75874123,347500258080')).toEqual([
      { year: 2026, month: 5, spendingCategory: 'other', transactionCount: 75874123, amountNtd: 347500258080 },
    ]);
  });
  it('rejects unknown groups, industries, regions, months and headers', () => {
    expect(() => parseCreditCardSpendingByAge(age('202609,臺灣,食,20-24歲,1,1'))).toThrow('分組');
    expect(() => parseCreditCardSpendingByAge(age('202609,臺灣,醫療,未滿20歲,1,1'))).toThrow('產業別');
    expect(() => parseCreditCardSpendingByAge(age('202609,臺北市,食,未滿20歲,1,1'))).toThrow('地區');
    expect(() => parseCreditCardSpendingByAge(age('202613,臺灣,食,未滿20歲,1,1'))).toThrow('年月');
    expect(() => parseCreditCardSpendingByAge(income('202609,臺灣,食,未達50萬,1,1'))).toThrow('表頭');
  });
  it('requires the age and income files to add up to the same totals', () => {
    const byAge = parseCreditCardSpendingByAge(age('202609,臺灣,食,未滿20歲,1,10', '202609,臺灣,食,80(含)歲以上,2,20'));
    expect(() => assertSameTotals(byAge, parseCreditCardSpendingByIncome(income('202609,臺灣,食,未達50萬,3,30')))).not.toThrow();
    expect(() => assertSameTotals(byAge, parseCreditCardSpendingByIncome(income('202609,臺灣,食,未達50萬,3,29')))).toThrow('2026-09 food');
    expect(() => assertSameTotals(byAge, [])).toThrow('不完整');
  });
});
