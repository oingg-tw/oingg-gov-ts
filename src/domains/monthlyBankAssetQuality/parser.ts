import { bankShortName } from '@/shared/bankNames';
import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

export interface MonthlyBankAssetQualityPoint {
  year: number;
  month: number; // 1-12
  bankName: string;
  depositMillionNtd: number | null;
  cumulativePretaxIncomeMillionNtd: number | null;
  totalLoanMillionNtd: number | null;
  nonPerformingLoanMillionNtd: number | null;
  nonPerformingLoanRatioPct: number | null;
  loanLossAllowanceMillionNtd: number | null;
  allowanceCoverageRatioPct: number | null;
  netWorthMillionNtd: number | null;
}

const HEADER = '銀行別,存款,稅前盈餘,放款總額,逾期放款總額,貼現及放款提列之備抵呆帳,淨值,逾放比率(%),備抵呆帳/逾期放款(%)';

const parseMonth = (rocYear: string, month: string) => ({ year: Number(rocYear) + 1911, month: Number(month) });
const parseBank = (period: { year: number; month: number }, [name, ...figures]: string[]): MonthlyBankAssetQualityPoint => {
  if (figures.length !== 8) throw new Error(`本國銀行資產品質 ${name}：有 ${figures.length} 個數字（預期 8），來源格式可能已變更。`);
  const [deposit, income, loan, npl, allowance, netWorth, ratio, coverage] = figures.map((figure) => parseSourceNumber(figure, ['-', ''], `本國銀行資產品質 ${period.year}-${period.month} ${name}`)) as (number | null)[];
  return {
    ...period,
    bankName: bankShortName(name!),
    depositMillionNtd: deposit!,
    cumulativePretaxIncomeMillionNtd: income!,
    totalLoanMillionNtd: loan!,
    nonPerformingLoanMillionNtd: npl!,
    nonPerformingLoanRatioPct: ratio!,
    loanLossAllowanceMillionNtd: allowance!,
    allowanceCoverageRatioPct: npl === 0 ? null : coverage!, // 沒有逾期放款時來源有時寫 0，除不出來
    netWorthMillionNtd: netWorth!,
  };
};

/** 銀行局 CSV：只有最新一個月，月份寫在最後一列（「單位:新臺幣百萬元，%,資料月份：115年10月」）。 */
export const parseMonthlyBankAssetQuality = (csv: string): MonthlyBankAssetQualityPoint[] => {
  const [header, ...rows] = parseCsv(csv);
  const period = /資料月份：(\d{3})年(\d{1,2})月/.exec(rows.pop()?.join(',') ?? '');
  if (header?.join(',') !== HEADER || !period) throw new Error(`本國銀行資產品質：欄位名稱（${header?.join(',')}）或最後一列的資料月份對不上，來源格式可能已變更。`);
  return rows.map((row) => parseBank(parseMonth(period[1]!, period[2]!), row));
};

/** data/history/bank-asset-quality.csv.gz：同樣的欄，前面多一欄民國年月（9407、11509）。 */
export const parseBankAssetQualityHistory = (csv: string): MonthlyBankAssetQualityPoint[] =>
  parseCsv(csv)
    .slice(1)
    .map(([period, ...row]) => parseBank(parseMonth(period!.slice(0, -2), period!.slice(-2)), row));
