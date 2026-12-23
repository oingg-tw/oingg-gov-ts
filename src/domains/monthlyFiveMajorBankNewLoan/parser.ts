import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

// 來源的欄位，每種貸款各有金額（新台幣百萬元）和利率（年息 %）
const LOAN_TYPES = {
  購屋貸款: 'mortgage',
  資本支出貸款: 'capital_expenditure',
  週轉金貸款: 'working_capital',
  消費性貸款: 'consumer',
  合計: 'total',
} as const;
const HEADER = ['期間', ...Object.keys(LOAN_TYPES).flatMap((name) => [`${name}-金額`, `${name}-利率`])].join(',');

export interface MonthlyFiveMajorBankNewLoanPoint {
  year: number; // 西元年
  month: number; // 1-12
  loanType: (typeof LOAN_TYPES)[keyof typeof LOAN_TYPES];
  loanAmountMillionNtd: number;
  averageRatePercent: number;
}

// 2026-12-23 用真實檔案核對過：1997M01 起每月一列、11 欄，沒有缺值。
export const parseMonthlyFiveMajorBankNewLoan = (csv: string): MonthlyFiveMajorBankNewLoanPoint[] => {
  const [head, ...rows] = parseCsv(csv);
  if (head?.join(',') !== HEADER) throw new Error('央行五大銀行新承做放款的表頭欄位跟預期不符，格式可能已變更。');
  return rows.flatMap(([period = '', ...values]) => {
    const [, year, month] = /^(\d{4})M(0[1-9]|1[0-2])$/.exec(period) ?? [];
    if (!year) throw new Error(`央行五大銀行新承做放款的期間「${period}」不是 YYYYMmm，來源格式可能已變更。`);
    return Object.entries(LOAN_TYPES).map(([name, loanType], i) => ({
      year: Number(year),
      month: Number(month),
      loanType,
      loanAmountMillionNtd: parseSourceNumber(values[i * 2], [], `五大銀行新承做放款 ${period} ${name} 金額`)!,
      averageRatePercent: parseSourceNumber(values[i * 2 + 1], [], `五大銀行新承做放款 ${period} ${name} 利率`)!,
    }));
  });
};
