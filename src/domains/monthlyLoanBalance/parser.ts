import { AGE_FILES, parseJcicRows, parseMonthlyNewMortgageByCounty } from '@/domains/monthlyNewLoan/parser';
import type { BorrowerAgeGroup } from '@/domains/monthlyNewLoan/types';
import { countyCodeOf } from '@/shared/countyCodes';
import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

// 聯徵中心的餘額、分布、建築貸款、信用卡利率、逾放比，都是整段歷史的 CSV。2026-12-26 用真實檔案核對過，沒有缺值。
interface Month {
  year: number; // 西元年
  month: number; // 1-12
}

export type LoanBalanceType = 'mortgage' | 'personal_loan' | 'auto_loan';
export interface MonthlyLoanBalanceByAgePoint extends Month {
  loanType: LoanBalanceType;
  ageGroup: BorrowerAgeGroup;
  borrowerCount: number;
  balanceThousandNtd: number;
  averageRatePercent: number;
}

const BALANCE_FILES: Record<LoanBalanceType, { header: string; ageGroups: Record<string, BorrowerAgeGroup> }> = {
  mortgage: AGE_FILES.mortgage,
  personal_loan: { header: '年,月,年齡,個人信貸總人數,個人信貸總金額[仟元],個人信貸平均利率[%]', ageGroups: AGE_FILES.personal_loan.ageGroups },
  auto_loan: { header: '年,月,年齡,個人車貸總人數,個人車貸總金額[仟元],個人車貸平均利率[%]', ageGroups: AGE_FILES.personal_loan.ageGroups },
};

export const parseLoanBalanceByAge = (csv: string, loanType: LoanBalanceType): MonthlyLoanBalanceByAgePoint[] => {
  const { header, ageGroups } = BALANCE_FILES[loanType];
  return parseJcicRows(csv, header, `${loanType} 餘額年齡別`).map(({ group, label, figures }) => {
    const { year, month, borrowerCount, loanAmountThousandNtd, averageRatePct } = figures;
    const ageGroup = ageGroups[group];
    if (!ageGroup) throw new Error(`${label}：沒看過的年齡區間，來源格式可能已變更。`);
    return { year, month, loanType, ageGroup, borrowerCount, balanceThousandNtd: loanAmountThousandNtd, averageRatePercent: averageRatePct };
  });
};

export const parseMortgageBalanceByCounty = (csv: string) =>
  parseMonthlyNewMortgageByCounty(csv).map(({ loanAmountThousandNtd, averageRatePct, ...point }) => ({
    ...point,
    balanceThousandNtd: loanAmountThousandNtd,
    averageRatePercent: averageRatePct,
  }));

const parseMonthRows = (csv: string, header: string, first: string, name: string) => {
  const [head, ...rows] = parseCsv(csv);
  if (head?.join(',') !== header) throw new Error(`聯徵中心${name}的表頭欄位跟預期不符，格式可能已變更。`);
  if (`${rows[0]?.[0]}-${rows[0]?.[1]}` !== first) throw new Error(`聯徵中心${name}不是從 ${first} 開始，檔案可能不完整。`);
  return rows.map((row) => {
    const [year = '', month = '', ...cells] = row;
    const label = `聯徵中心${name} ${year}-${month}`;
    if (row.length !== head.length || !/^20\d{2}$/.test(year) || !/^(0[1-9]|1[0-2])$/.test(month)) {
      throw new Error(`${label}：欄數或年月不對，來源格式可能已變更。`);
    }
    return { year: Number(year), month: Number(month), label, cells, n: (i: number) => parseSourceNumber(cells[i], [], `${label} 第 ${i + 3} 欄`)! };
  });
};

export type DistributionLoanType = LoanBalanceType | 'student_loan' | 'total';
export type LoanBasis = 'outstanding' | 'new';
export interface MonthlyPersonalLoanDistributionPoint extends Month {
  loanType: DistributionLoanType;
  loanBasis: LoanBasis;
  borrowerCount: number;
  totalAmountThousandNtd: number;
  averageAmountThousandNtd: number;
  p25AmountThousandNtd: number;
  medianAmountThousandNtd: number;
  p75AmountThousandNtd: number;
}

const DISTRIBUTION_NAMES: Record<DistributionLoanType, string> = {
  mortgage: '個人房貸',
  personal_loan: '個人信貸',
  auto_loan: '個人車貸',
  student_loan: '個人學貸',
  total: '個人貸款',
};

export const parsePersonalLoanDistribution = (csv: string, loanType: DistributionLoanType, loanBasis: LoanBasis): MonthlyPersonalLoanDistributionPoint[] => {
  const name = `${loanBasis === 'new' ? '新增' : ''}${DISTRIBUTION_NAMES[loanType]}`;
  const header = `年,月,${name}總人數,${name}總金額[仟元],${name}平均金額[仟元],${name}金額第25百分位數[仟元],${name}金額第50百分位數[仟元],${name}金額第75百分位數[仟元]`;
  return parseMonthRows(csv, header, '2012-01', name).map(({ year, month, label, n }) => {
    const [p25, median, p75] = [n(3), n(4), n(5)];
    if (p25 > median || median > p75) throw new Error(`${label}：百分位數沒有由小到大，欄位可能錯位。`);
    return {
      year,
      month,
      loanType,
      loanBasis,
      borrowerCount: n(0),
      totalAmountThousandNtd: n(1),
      averageAmountThousandNtd: n(2),
      p25AmountThousandNtd: p25,
      medianAmountThousandNtd: median,
      p75AmountThousandNtd: p75,
    };
  });
};

export interface MonthlyConstructionLoanByRegionPoint extends Month {
  regionName: string; // 八個縣市，加「其他」
  countyCode: string | null;
  balanceThousandNtd: number;
  newLoanAmountThousandNtd: number;
}

export const parseConstructionLoanByRegion = (balanceCsv: string, newCsv: string): MonthlyConstructionLoanByRegionPoint[] => {
  const keyOf = (r: { year: number; month: number; cells: string[] }) => `${r.year}-${r.month} ${r.cells[0]}`;
  const added = new Map(parseMonthRows(newCsv, '年,月,地區別,新增貸款餘額[仟元]', '2021-01', '新增建築貸款').map((r) => [keyOf(r), r.n(1)]));
  const balances = parseMonthRows(balanceCsv, '年,月,地區別,貸款餘額[仟元]', '2021-01', '建築貸款餘額');
  if (added.size !== balances.length) throw new Error('聯徵中心建築貸款的餘額和新增兩個檔列數不同，可能只更新了一個。');
  return balances.map((r) => {
    const regionName = r.cells[0]!;
    const countyCode = countyCodeOf(regionName);
    const newLoanAmountThousandNtd = added.get(keyOf(r));
    if ((!countyCode && regionName !== '其他') || newLoanAmountThousandNtd === undefined) {
      throw new Error(`${r.label} ${regionName}：沒看過的地區，或新增的檔案沒有這一列。`);
    }
    return { year: r.year, month: r.month, regionName, countyCode, balanceThousandNtd: r.n(1), newLoanAmountThousandNtd };
  });
};

export interface MonthlyCreditCardRateDistributionPoint extends Month {
  rateFromPercent: number;
  rateToPercent: number | null; // 最高一級沒有上限
  sharePercent: number;
}

const RATE_BANDS: [number, number | null][] = [
  [0, 2],
  [2, 4],
  [4, 6],
  [6, 8],
  [8, 10],
  [10, 12],
  [12, 14],
  [14, null],
];

export const parseCreditCardRateDistribution = (csv: string): MonthlyCreditCardRateDistributionPoint[] => {
  const header = `年,月,${RATE_BANDS.map(([from, to]) => (to === null ? `${from}以上[%]` : `${from}-${to}[%]`)).join(',')}`;
  return parseMonthRows(csv, header, '2016-01', '信用卡利率分布').flatMap(({ year, month, label, n }) => {
    const points = RATE_BANDS.map(([rateFromPercent, rateToPercent], i) => ({ year, month, rateFromPercent, rateToPercent, sharePercent: n(i) }));
    const total = points.reduce((sum, p) => sum + p.sharePercent, 0);
    if (Math.abs(total - 100) > 0.1) throw new Error(`${label}：各級距加起來是 ${total.toFixed(2)}%，不是 100%，欄位可能錯位。`);
    return points;
  });
};

export interface AnnualLoanDelinquencyPoint {
  year: number; // 西元年，年底的狀況
  sex: 'male' | 'female';
  ageGroup: string; // 來源改過分段，前後年不一樣
  loanType: string;
  borrowerCount: number;
  accountCount: number;
  creditLimitMillionNtd: number;
  balanceMillionNtd: number;
  overdueRatioPercent: number | null; // 餘額 0 時算不出來，來源寫 "-"
}

const SEXES: Record<string, 'male' | 'female'> = { 1: 'male', 2: 'female' };
const NPL_AGE_GROUPS: Record<string, string> = {
  '20以下': 'age_20_under',
  '20-45': 'age_20_45',
  '45以上': 'age_45_over',
  '18-29': 'age_18_29',
  '30-45': 'age_30_45',
  '46-64': 'age_46_64',
  '65以上': 'age_65_over',
  其他: 'other',
};
const NPL_LOAN_TYPES: Record<string, string> = {
  '1.房貸(含修繕)': 'mortgage',
  '2.車貸': 'auto_loan',
  '3.現金卡': 'cash_card',
  '4.事業體用途(非法人組織)': 'business',
  '5.其他個人放款': 'other_personal',
};

export const parseAnnualLoanDelinquency = (csv: string): AnnualLoanDelinquencyPoint[] =>
  parseMonthRows(csv, '年,月,性別,年齡,授信類別,人數,額度,件數,平均每筆額度,餘額,逾期放款比率', '2021-12', '年齡別逾放比').map(({ year, month, label, cells, n }) => {
    const [sexCode = '', age = '', type = ''] = cells;
    const [sex, ageGroup, loanType] = [SEXES[sexCode], NPL_AGE_GROUPS[age], NPL_LOAN_TYPES[type]];
    if (month !== 12 || !sex || !ageGroup || !loanType) throw new Error(`${label}：不是 12 月，或沒看過的性別、年齡、授信類別（${sexCode} ${age} ${type}）。`);
    const overdueRatio = parseSourceNumber(cells[8], ['-'], `${label} 逾期放款比率`);
    return {
      year,
      sex,
      ageGroup,
      loanType,
      borrowerCount: n(3),
      accountCount: n(5),
      creditLimitMillionNtd: n(4),
      balanceMillionNtd: n(7),
      overdueRatioPercent: overdueRatio === null ? null : Number((overdueRatio * 100).toFixed(6)), // 來源是小數，0.0005 = 0.05%
    };
  });
