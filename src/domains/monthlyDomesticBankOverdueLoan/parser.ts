import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

const HEADER = '民國年月,逾期放款餘額(金額百萬元(新台幣)),放款總餘額(金額百萬元(新台幣)),逾放比率(%),備抵呆帳餘額(金額百萬元(新台幣)),逾期放款覆蓋率(%)';

/** 央行「本國銀行逾放比率序時表」：一個月一列，民國 105 年 1 月起，沒有缺值。 */
export const parseMonthlyDomesticBankOverdueLoan = (csv: string) => {
  const [header, ...rows] = parseCsv(csv);
  if (header?.join(',') !== HEADER) throw new Error(`本國銀行逾放比率：欄位名稱對不上（${header?.join(',')}），來源格式可能已變更。`);
  return rows.map((row) => {
    const match = /^(\d{3})(0[1-9]|1[0-2])$/.exec(row[0]!);
    if (!match || row.length !== 6) throw new Error(`本國銀行逾放比率：這一列看不懂（${row.join(',')}）。`);
    const [npl, loan, ratio, allowance, coverage] = row.slice(1).map((figure) => parseSourceNumber(figure, [], `本國銀行逾放比率 ${row[0]}`)!) as [number, number, number, number, number];
    return {
      year: Number(match[1]) + 1911,
      month: Number(match[2]),
      nonPerformingLoanMillionNtd: npl,
      totalLoanMillionNtd: loan,
      nonPerformingLoanRatioPct: ratio,
      loanLossAllowanceMillionNtd: allowance,
      allowanceCoverageRatioPct: coverage,
    };
  });
};
