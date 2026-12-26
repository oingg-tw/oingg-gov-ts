import type { BorrowerAgeGroup, MonthlyNewLoanByAgePoint, MonthlyNewMortgageByCountyPoint, NewLoanType } from '@/domains/monthlyNewLoan/types';
import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

// 聯徵中心三份檔都已用真實檔案核對過（2026-12-22）：UTF-8 with BOM、6 欄，欄序都是 年、月、分組、人數、金額（千元）、平均利率（%），
// 只有表頭文字不同；每份都是 2012-01 起的整段歷史，最後有一列空白。
const FIRST_YEAR = 2012;

export const AGE_FILES: Record<NewLoanType, { header: string; ageGroups: Record<string, BorrowerAgeGroup> }> = {
  mortgage: {
    header: '年,月,借款人年齡區間,人數,授信餘額[仟元],平均利率[%]',
    ageGroups: { '20-30': 'age_20_30', '30-40': 'age_30_40', '40-50': 'age_40_50', '50-60': 'age_50_60', '60以上': 'age_60_over' },
  },
  personal_loan: {
    header: '年,月,年齡,新增個人信貸總人數,新增個人信貸總金額[仟元],新增個人信貸平均利率[%]',
    ageGroups: {
      '01. <-30歲': 'age_30_under',
      '02. >30-40歲': 'age_30_40',
      '03. >40-50歲': 'age_40_50',
      '04. >50-60歲': 'age_50_60',
      '05. >60歲': 'age_60_over',
    },
  },
};
const COUNTY_HEADER = '年,月,擔保品所在縣市別,人數,授信餘額[仟元],平均利率[%]';

export const parseJcicRows = (csv: string, header: string, name: string) => {
  const [head, ...rows] = parseCsv(csv);
  if (head?.join(',') !== header) throw new Error(`聯徵中心${name}的表頭欄位跟預期不符，格式可能已變更。`);
  const parsed = rows.map((row) => {
    if (row.length !== 6) throw new Error(`聯徵中心${name}有一列是 ${row.length} 欄（預期 6），來源格式可能已變更：「${row.join(',').slice(0, 80)}」`);
    const [year, month, group, count, amount, rate] = row as [string, string, string, string, string, string];
    const label = `聯徵中心${name} ${year}-${month} ${group}`;
    if (!/^20\d{2}$/.test(year) || !/^(0[1-9]|1[0-2])$/.test(month)) throw new Error(`${label}：年月不對，來源格式可能已變更。`);
    return {
      group,
      label,
      figures: {
        year: Number(year),
        month: Number(month),
        borrowerCount: parseSourceNumber(count, [], `${label} 人數`)!,
        loanAmountThousandNtd: parseSourceNumber(amount, [], `${label} 金額`)!,
        averageRatePct: parseSourceNumber(rate, [], `${label} 平均利率`)!,
      },
    };
  });
  // 每次整批重建，來源哪天改成只放最近幾年時不能照寫，不然前面的歷史會不見。
  const first = parsed[0]?.figures;
  if (first?.year !== FIRST_YEAR || first.month !== 1) throw new Error(`聯徵中心${name}不是從 ${FIRST_YEAR}-01 開始，檔案可能不完整。`);
  return parsed;
};

export const parseMonthlyNewLoanByAge = (csv: string, loanType: NewLoanType): MonthlyNewLoanByAgePoint[] => {
  const { header, ageGroups } = AGE_FILES[loanType];
  return parseJcicRows(csv, header, loanType === 'mortgage' ? '房貸年齡別' : '個人信貸年齡別').map(({ group, label, figures }) => {
    const ageGroup = ageGroups[group];
    if (!ageGroup) throw new Error(`${label}：沒看過的年齡區間，來源格式可能已變更。`);
    return { ...figures, loanType, ageGroup };
  });
};

export const parseMonthlyNewMortgageByCounty = (csv: string): MonthlyNewMortgageByCountyPoint[] =>
  parseJcicRows(csv, COUNTY_HEADER, '房貸縣市別').map(({ group, label, figures }) => {
    const [, countyCode, countyName] = /^([A-Z])(.+)$/.exec(group) ?? [];
    if (!countyCode || !countyName) throw new Error(`${label}：縣市不是「英文字母＋名稱」，來源格式可能已變更。`);
    return { ...figures, countyCode, countyName };
  });
