import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

export interface CreditCardSpendingFigures {
  year: number; // 西元年
  month: number; // 1-12
  spendingCategory: string;
  transactionCount: number;
  amountNtd: number; // 新台幣元
}
export type CreditCardSpendingByAgePoint = CreditCardSpendingFigures & { ageGroup: string };
export type CreditCardSpendingByIncomePoint = CreditCardSpendingFigures & { incomeGroup: string };

const SPENDING_CATEGORIES: Record<string, string> = {
  食: 'food',
  衣: 'clothing',
  住: 'housing',
  行: 'transportation',
  文教康樂: 'education_recreation',
  百貨: 'department_store',
  其他: 'other',
};
// 每段都含下限、不含上限，來源寫「20(含)-25歲」
const AGE_GROUPS: Record<string, string> = {
  '未滿20歲': 'age_20_under',
  ...Object.fromEntries([20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75].map((n) => [`${n}(含)-${n + 5}歲`, `age_${n}_${n + 5}`])),
  '80(含)歲以上': 'age_80_over',
};
const INCOME_GROUPS: Record<string, string> = {
  '未達50萬': 'income_500k_under',
  ...Object.fromEntries([50, 75, 100, 125, 150, 175].map((n) => [`${n}(含)-${n + 25}萬`, `income_${n}0k_${n + 25}0k`])),
  '200(含)萬以上': 'income_2000k_over',
};

// 2026-12-26 用三份真實檔案核對過：UTF-8 with BOM，2014-01 起每月每組一列，沒有缺值；地區只有「臺灣」。
const parseRows = (csv: string, name: string, groupColumn?: string) => {
  const [head, ...rows] = parseCsv(csv);
  const header = ['年月', '地區', '信用卡產業別', ...(groupColumn ? [groupColumn] : []), '信用卡交易筆數', '信用卡交易金額[新臺幣]'];
  if (head?.join(',') !== header.join(',')) throw new Error(`信用卡消費${name}的表頭欄位跟預期不符，格式可能已變更。`);
  return rows.map((row) => {
    const label = `信用卡消費${name} ${row.slice(0, -2).join(' ')}`;
    const [, year, month] = /^(20\d{2})(0[1-9]|1[0-2])$/.exec(row[0] ?? '') ?? [];
    const spendingCategory = SPENDING_CATEGORIES[row[2] ?? ''];
    if (row.length !== header.length || !year || row[1] !== '臺灣' || !spendingCategory) {
      throw new Error(`${label}：欄數、年月、地區或產業別跟預期不符，來源格式可能已變更。`);
    }
    const figures: CreditCardSpendingFigures = {
      year: Number(year),
      month: Number(month),
      spendingCategory,
      transactionCount: parseSourceNumber(row.at(-2), [], `${label} 筆數`)!,
      amountNtd: parseSourceNumber(row.at(-1), [], `${label} 金額`)!,
    };
    return { figures, group: row[3] ?? '', label };
  });
};

const codeOf = (codes: Record<string, string>, group: string, label: string): string => {
  const code = codes[group];
  if (!code) throw new Error(`${label}：沒看過的分組，來源格式可能已變更。`);
  return code;
};

export const parseCreditCardSpendingByAge = (csv: string): CreditCardSpendingByAgePoint[] =>
  parseRows(csv, '依年齡', '年齡層').map(({ figures, group, label }) => ({ ...figures, ageGroup: codeOf(AGE_GROUPS, group, label) }));

export const parseCreditCardSpendingByIncome = (csv: string): CreditCardSpendingByIncomePoint[] =>
  parseRows(csv, '依年收入', '年收入').map(({ figures, group, label }) => ({ ...figures, incomeGroup: codeOf(INCOME_GROUPS, group, label) }));

export const parseCreditCardOnlineSpending = (csv: string): CreditCardSpendingFigures[] => parseRows(csv, '網路購物').map(({ figures }) => figures);

/** 依年齡、依年收入是同一批交易的兩種分法，每月每個產業的合計要一樣（2026-12-26 核對過全部 1,071 格）；不一樣代表有一份檔不完整。 */
export const assertSameTotals = (byAge: CreditCardSpendingFigures[], byIncome: CreditCardSpendingFigures[]): void => {
  const totals = new Map<string, { count: number; amount: number }>();
  const add = (points: CreditCardSpendingFigures[], sign: 1 | -1) => {
    for (const p of points) {
      const key = `${p.year}-${String(p.month).padStart(2, '0')} ${p.spendingCategory}`;
      const t = totals.get(key) ?? { count: 0, amount: 0 };
      totals.set(key, { count: t.count + sign * p.transactionCount, amount: t.amount + sign * p.amountNtd });
    }
  };
  add(byAge, 1);
  add(byIncome, -1);
  const different = [...totals].filter(([, t]) => t.count !== 0 || t.amount !== 0).map(([key]) => key);
  if (different.length > 0) throw new Error(`信用卡消費依年齡和依年收入的合計有 ${different.length} 格不同（例如 ${different[0]}），檔案可能不完整。`);
};
