import { describe, it, expect } from 'vitest';
import { parseMonthlyNewLoanByAge, parseMonthlyNewMortgageByCounty } from '@/domains/monthlyNewLoan/parser';

// 真實檔案的列（2026-12-22 抓的）
const mortgage = '"年","月","借款人年齡區間","人數","授信餘額[仟元]","平均利率[%]"\r\n2012,01,"20-30",2277,9507937,1.8100973101\r\n2026,06,"60以上",991,10118997,2.6910727938\r\n\r\n';
const personal =
  '"年","月","年齡","新增個人信貸總人數","新增個人信貸總金額[仟元]","新增個人信貸平均利率[%]"\r\n2012,01,"01. <-30歲",9837,2360107,5.41923\r\n2026,07,"05. >60歲",1786,21549499,5.00742\r\n';
const county = '"年","月","擔保品所在縣市別","人數","授信餘額[仟元]","平均利率[%]"\r\n2012,01,"E高雄市",1025,4240555,2.0732558468\r\n2012,01,"S高雄市",621,2105385,1.8308302703\r\n';

describe('monthly new loan parsers', () => {
  it('reads mortgages and personal loans by age', () => {
    expect(parseMonthlyNewLoanByAge(mortgage, 'mortgage')).toEqual([
      { year: 2012, month: 1, loanType: 'mortgage', ageGroup: 'age_20_30', borrowerCount: 2277, loanAmountThousandNtd: 9507937, averageRatePct: 1.8100973101 },
      { year: 2026, month: 6, loanType: 'mortgage', ageGroup: 'age_60_over', borrowerCount: 991, loanAmountThousandNtd: 10118997, averageRatePct: 2.6910727938 },
    ]);
    expect(parseMonthlyNewLoanByAge(personal, 'personal_loan').map((p) => p.ageGroup)).toEqual(['age_30_under', 'age_60_over']);
  });

  it('keeps the county code because two codes share the name 高雄市', () => {
    expect(parseMonthlyNewMortgageByCounty(county).map((p) => [p.countyCode, p.countyName])).toEqual([
      ['E', '高雄市'],
      ['S', '高雄市'],
    ]);
  });

  it.each([
    ['another file', personal, /表頭/],
    ['an unknown age group', mortgage.replace('60以上', '60-70'), /年齡區間/],
    ['a non-numeric rate', mortgage.replace('2.6910727938', 'N/A'), /無法解析的數字/],
    ['a bad month', mortgage.replace('2026,06', '2026,13'), /年月不對/],
    ['a file that starts later', mortgage.replace('2012,01', '2022,01'), /不是從 2012-01 開始/],
    ['a truncated download', mortgage.trimEnd().slice(0, -30), /引號沒有成對|欄/],
  ])('throws on %s', (_, csv, message) => {
    expect(() => parseMonthlyNewLoanByAge(csv, 'mortgage')).toThrow(message);
  });
});
