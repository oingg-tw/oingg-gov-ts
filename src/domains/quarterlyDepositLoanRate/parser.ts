import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

const INSTITUTIONS = {
  本國銀行: 'domestic_bank',
  外國銀行在台分行: 'foreign_bank_branch',
  信用合作社: 'credit_cooperative',
  農漁會信用部: 'farmers_fishers_credit_department',
  信託投資公司: 'trust_investment_company',
} as const;
const HEADER = ['期間', ...Object.keys(INSTITUTIONS).flatMap((name) => [`${name}-存款`, `${name}-放款`])].join(',');

/** 央行「存放款加權平均利率」：一季一列、每類機構兩欄，1997 年第 1 季起。 */
export const parseQuarterlyDepositLoanRate = (csv: string) => {
  const [header, ...rows] = parseCsv(csv);
  if (header?.join(',') !== HEADER) throw new Error(`存放款加權平均利率：欄位名稱對不上（${header?.join(',')}），來源格式可能已變更。`);
  return rows.flatMap(([period, ...rates]) => {
    const match = /^(\d{4})Q([1-4])$/.exec(period!);
    if (!match || rates.length !== 10) throw new Error(`存放款加權平均利率：這一列看不懂（${period}，${rates.length} 欄）。`);
    return Object.values(INSTITUTIONS).map((institutionType, i) => ({
      year: Number(match[1]),
      quarter: Number(match[2]),
      institutionType,
      averageDepositRatePct: parseSourceNumber(rates[i * 2], ['-'], `${period} ${institutionType} 存款利率`),
      averageLoanRatePct: parseSourceNumber(rates[i * 2 + 1], ['-'], `${period} ${institutionType} 放款利率`),
    }));
  });
};
