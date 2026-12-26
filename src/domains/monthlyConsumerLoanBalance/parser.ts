import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

export interface MonthlyConsumerLoanBalancePoint {
  year: number; // 西元年
  month: number; // 1-12
  loanType: string;
  balanceMillionNtd: number;
  yoyChangePercent: number | null;
}

// 前面是消費者貸款的小計和細項，最後一項建築貸款不在小計裡
const LOAN_TYPES: [string, string][] = [
  ['消費者貸款-小計', 'consumer_total'],
  ['消費者貸款-購置住宅貸款', 'mortgage'],
  ['消費者貸款-房屋修繕貸款', 'home_improvement'],
  ['消費者貸款-汽車貸款', 'auto'],
  ['消費者貸款-機關團體職工福利貸款', 'employee_welfare'],
  ['消費者貸款-其他個人消費性貸款', 'other_consumer'],
  ['消費者貸款-信用卡循環信用餘額', 'credit_card_revolving'],
  ['建築貸款', 'construction'],
];
const HEADER = ['期間', ...LOAN_TYPES.flatMap(([name]) => [`${name}-原始值`, `${name}-年增率`])].join(',');

// 2026-12-26 用真實檔案核對過：一列一個月，值和年增率交錯，"-" 是還沒有資料（1988-06 以前、信用卡循環 1996 年以前），不存列。小計等於各項加總，容許四捨五入差 3。
export const parseMonthlyConsumerLoanBalance = (csv: string): MonthlyConsumerLoanBalancePoint[] => {
  const [head, ...rows] = parseCsv(csv);
  if (head?.join(',') !== HEADER) throw new Error('央行消費者貸款及建築貸款餘額的表頭欄位跟預期不符，格式可能已變更。');
  return rows.flatMap(([period = '', ...values]) => {
    const [, year, month] = /^(\d{4})M(0[1-9]|1[0-2])$/.exec(period) ?? [];
    if (!year || values.length !== LOAN_TYPES.length * 2) throw new Error(`央行消費者貸款餘額有一列看不懂：「${period}」，來源格式可能已變更。`);
    const points = LOAN_TYPES.flatMap(([name, loanType], i) => {
      const label = `央行 ${name} ${period}`;
      const balance = parseSourceNumber(values[i * 2], ['-'], label);
      const yoy = parseSourceNumber(values[i * 2 + 1], ['-'], `${label} 年增率`);
      return balance === null ? [] : [{ year: Number(year), month: Number(month), loanType, balanceMillionNtd: balance, yoyChangePercent: yoy }];
    });
    const total = points.find((p) => p.loanType === 'consumer_total');
    const parts = points.filter((p) => p.loanType !== 'consumer_total' && p.loanType !== 'construction').reduce((sum, p) => sum + p.balanceMillionNtd, 0);
    if (total && Math.abs(total.balanceMillionNtd - parts) > 3) throw new Error(`央行消費者貸款餘額 ${period}：各項加總跟小計差 ${total.balanceMillionNtd - parts}，欄位可能錯位。`);
    return points;
  });
};
