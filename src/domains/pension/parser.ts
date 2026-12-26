import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';
import { rocDate, rocMonthEnd } from '@/shared/rocDate';

// 勞動部（勞保局、勞動基金運用局）的退休金參數和統計。2026-12-26 都用真實檔案核對過，沒有缺值。
interface Effective {
  effectiveFrom: Date;
  effectiveTo: Date | null; // null 是現在還適用
}

const readRows = (csv: string, header: string, name: string) => {
  const [head, ...rows] = parseCsv(csv);
  if (head?.join(',') !== header) throw new Error(`勞動部${name}的表頭欄位跟預期不符，格式可能已變更。`);
  return rows.map((row) => {
    const label = `勞動部${name} ${row.slice(0, 3).join(' ')}`;
    if (row.length !== head.length) throw new Error(`${label}：有 ${row.length} 欄（預期 ${head.length}），來源格式可能已變更。`);
    return { row, label, n: (i: number) => parseSourceNumber(row[i], [], `${label} 第 ${i + 1} 欄`)! };
  });
};

// 「45年6月至49年1月」「114年1月起至114年12月」「115年1月起」
const parsePeriod = (text: string, label: string): Effective => {
  const [, y1, m1, y2, m2, open] = /^(\d{2,3})年(\d{1,2})月(?:起?至(\d{2,3})年(\d{1,2})月|(起))$/.exec(text) ?? [];
  if (!y1 || !m1 || (!y2 && !open)) throw new Error(`${label}：看不懂的適用期間「${text}」。`);
  return { effectiveFrom: rocDate(y1, m1, 1), effectiveTo: y2 && m2 ? rocMonthEnd(y2, m2) : null };
};
const parseGrade = (text: string, label: string): number => {
  const [, grade] = /^第(\d+)級$/.exec(text) ?? [];
  if (!grade) throw new Error(`${label}：看不懂的級數「${text}」。`);
  return Number(grade);
};

export interface LaborInsuranceSalaryGradePoint extends Effective {
  grade: number;
  monthlyInsuredSalaryNtd: number;
}
export const parseLaborInsuranceSalaryGrade = (csv: string): LaborInsuranceSalaryGradePoint[] =>
  readRows(csv, '序號,級數,適用期間起迄,月投保薪資金額,備註', '勞保投保薪資分級').map(({ row, label, n }) => ({
    ...parsePeriod(row[2]!, label),
    grade: parseGrade(row[1]!, label),
    monthlyInsuredSalaryNtd: n(3),
  }));

export interface LaborPensionContributionGradePoint extends Effective {
  grade: number;
  monthlyContributionWageNtd: number;
}
export const parseLaborPensionContributionGrade = (csv: string): LaborPensionContributionGradePoint[] =>
  readRows(csv, '適用期間起迄,級數,月提繳工資金額/月提繳執行業務所得金額,生效日,備註', '勞退提繳分級').map(({ row, label, n }) => {
    const period = parsePeriod(row[0]!, label);
    const [, y, m, d] = /^(\d{3})(\d{2})(\d{2})$/.exec(row[3]!) ?? [];
    if (!y || !m || !d || rocDate(y, m, d).getTime() !== period.effectiveFrom.getTime()) throw new Error(`${label}：生效日「${row[3]}」跟適用期間對不起來。`);
    return { ...period, grade: parseGrade(row[1]!, label), monthlyContributionWageNtd: n(2) };
  });

export interface NationalPensionPremiumPoint extends Effective {
  monthlyInsuredAmountNtd: number;
  premiumRatePercent: number;
  generalPremiumNtd: number;
  lightReliefPremiumNtd: number;
  moderateReliefPremiumNtd: number;
  fullReliefPremiumNtd: number;
}
const PREMIUM_HEADER =
  '保費年月起,保費年月迄,月投保金額,保險費率百分比,一般民眾每月自付保險費金額元,所得未達當年度最低生活費2倍/輕度身心障礙每月自付保險費金額元,所得未達當年度最低收活費1.5倍/中度身心障礙/中低收入戶每月自付保險費金額元,低收入戶/重度以上身心障礙每月自付保險費金額元';
export const parseNationalPensionPremium = (csv: string): NationalPensionPremiumPoint[] =>
  readRows(csv, PREMIUM_HEADER, '國民年金保險費').map(({ row, label, n }) => {
    const [, y1, m1] = /^(\d{2,3})\/(\d{1,2})$/.exec(row[0]!) ?? [];
    const [, y2, m2] = /^(\d{2,3})\/(\d{1,2})$/.exec(row[1]!) ?? [];
    if (!y1 || !m1 || (row[1] !== '' && !y2)) throw new Error(`${label}：保費年月看不懂。`);
    return {
      effectiveFrom: rocDate(y1, m1, 1),
      effectiveTo: y2 && m2 ? rocMonthEnd(y2, m2) : null,
      monthlyInsuredAmountNtd: n(2),
      premiumRatePercent: Number((n(3) * 100).toFixed(4)), // 來源寫「百分比」，其實是小數
      generalPremiumNtd: n(4),
      lightReliefPremiumNtd: n(5),
      moderateReliefPremiumNtd: n(6),
      fullReliefPremiumNtd: n(7),
    };
  });

export interface NationalPensionSupplementPoint extends Effective {
  monthlySupplementNtd: number;
}
export const parseNationalPensionSupplement = (csv: string): NationalPensionSupplementPoint[] =>
  readRows(csv, '序號,適用西元年月起,適用西元年月迄,加計金額,備註', '國民年金加計金額').map(({ row, label, n }) => {
    const [, y1, m1] = /^(\d{4})(\d{2})$/.exec(row[1]!) ?? [];
    const [, y2, m2] = /^(\d{4})(\d{2})$/.exec(row[2]!) ?? [];
    if (!y1 || !m1 || (row[2] !== '' && !y2)) throw new Error(`${label}：適用年月看不懂。`);
    return { effectiveFrom: rocDate(Number(y1) - 1911, m1, 1), effectiveTo: y2 && m2 ? rocMonthEnd(Number(y2) - 1911, m2) : null, monthlySupplementNtd: n(3) };
  });

interface Month {
  year: number; // 西元年
  month: number; // 1-12
}
export interface MonthlyLaborPensionGuaranteedReturnPoint extends Month {
  guaranteedReturnRatePercent: number;
}
export const parseLaborPensionGuaranteedReturn = (csv: string): MonthlyLaborPensionGuaranteedReturnPoint[] =>
  readRows(csv, '年,月,最低保證收益率,備註,說明', '勞退最低保證收益率').map(({ row, label, n }) => {
    if (!/^20\d{2}$/.test(row[0]!) || !/^([1-9]|1[0-2])$/.test(row[1]!)) throw new Error(`${label}：年月看不懂。`);
    return { year: Number(row[0]), month: Number(row[1]), guaranteedReturnRatePercent: n(2) };
  });

export interface MonthlyNationalPensionFundReturnPoint extends Month {
  fundSizeNtd: number;
  ytdIncomeNtd: number;
  ytdReturnRatePercent: number;
}
export const parseNationalPensionFundReturn = (csv: string): MonthlyNationalPensionFundReturnPoint[] =>
  readRows(csv, '月別,基金運用餘額（金額）,基金收益數（金額）,收益率,備註', '國保基金經營概況').map(({ row, label, n }) => {
    const [, year, month] = /^(20\d{2})-(0[1-9]|1[0-2])$/.exec(row[0]!) ?? [];
    if (!year) throw new Error(`${label}：月別看不懂。`);
    return { year: Number(year), month: Number(month), fundSizeNtd: n(1), ytdIncomeNtd: n(2), ytdReturnRatePercent: n(3) };
  });

export interface AnnualLaborPensionClaimPoint {
  year: number;
  amountFromNtd: number;
  amountToNtd: number | null; // 最高一級沒有上限
  lumpSumCount: number;
  renewedLumpSumCount: number;
  survivorCount: number;
}
export const parseLaborPensionClaim = (csv: string): AnnualLaborPensionClaimPoint[] =>
  readRows(csv, '年度,金額級距,一次退休金核發筆數,續提退休金核發筆數,遺屬或指定請領人請領退休金核發筆數', '勞退核發金額級距').map(({ row, label, n }) => {
    const [, under, from, to, over] = /^(?:(\d+)以下|(\d+)-(\d+)|(\d+)以上)$/.exec(row[1]!) ?? [];
    if (!/^20\d{2}$/.test(row[0]!) || !(under ?? from ?? over)) throw new Error(`${label}：年度或金額級距看不懂。`);
    return {
      year: Number(row[0]),
      amountFromNtd: Number(from ?? over ?? 0),
      amountToNtd: over ? null : Number(to ?? Number(under) - 1),
      lumpSumCount: n(2),
      renewedLumpSumCount: n(3),
      survivorCount: n(4),
    };
  });

export interface AnnualLaborPensionWagePoint {
  year: number;
  ageGroup: string;
  averageContributionWageNtd: number;
}
export const parseLaborPensionWage = (csv: string): AnnualLaborPensionWagePoint[] =>
  readRows(csv, '序號,年度,年齡級距,平均提繳工資金額,備註', '勞退平均提繳工資').map(({ row, label, n }) => {
    const [, under, from, to, over] = /^(?:未滿(\d+)歲|(\d+)─(\d+)歲|(\d+)歲以上)$/.exec(row[2]!) ?? [];
    if (!/^20\d{2}$/.test(row[1]!) || !(under ?? from ?? over)) throw new Error(`${label}：年度或年齡級距看不懂。`);
    const ageGroup = under ? `age_${under}_under` : over ? `age_${over}_over` : `age_${from}_${to}`;
    return { year: Number(row[1]), ageGroup, averageContributionWageNtd: n(3) };
  });
