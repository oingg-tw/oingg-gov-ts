import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

const FEES = ['brokerageFee', 'transactionTax', 'managementFee', 'custodyFee', 'guaranteeFee', 'otherExpense', 'totalExpense'] as const;
type FeeField = `${(typeof FEES)[number]}${'Ntd' | 'Percent'}`;
export type MonthlyFundExpensePoint = {
  year: number; // 西元年
  month: number; // 1-12
  fundTaxId: string;
  fundTypeCode: string;
  companyName: string;
  fundName: string;
} & Record<FeeField, number>;

const HEADER =
  '年月,類型代號,基金統編,基金代號,會員代號,公司名稱,基金名稱,月手續費,月手續費_比率,月交易稅,月交易稅_比率,月經理費,月經理費_比率,月保管費,月保管費_比率,月保證費,月保證費_比率,月其他費用,月其他費用_比率,合計,合計_比率';

// 2026-12-26 用真實檔案核對過：只有最新一個月，一檔基金一列，統編不重複，沒有缺值。基金代號各家公司自己編、會重複，不收。
// ETF 和部分組合型、指數型基金（208 檔）的合計比六項相加少，來源沒有說明，照原樣存。
export const parseMonthlyFundExpense = (csv: string): MonthlyFundExpensePoint[] => {
  const [head, ...rows] = parseCsv(csv);
  if (head?.join(',') !== HEADER) throw new Error('投信投顧公會基金費用的表頭欄位跟預期不符，格式可能已變更。');
  return rows.map((row) => {
    const [period = '', fundTypeCode = '', fundTaxId = '', , , companyName = '', fundName = '', ...figures] = row.map((v) => v.trim());
    const label = `投信投顧公會基金費用 ${period} ${fundTaxId}`;
    const [, year, month] = /^(20\d{2})(0[1-9]|1[0-2])$/.exec(period) ?? [];
    if (!year || figures.length !== FEES.length * 2 || !fundTaxId || !fundTypeCode || !companyName || !fundName) {
      throw new Error(`${label}：欄數、年月或基金名稱跟預期不符，來源格式可能已變更。`);
    }
    const fees = Object.fromEntries(
      FEES.flatMap((fee, i) => [
        [`${fee}Ntd`, parseSourceNumber(figures[i * 2], [], `${label} ${fee}`)],
        [`${fee}Percent`, parseSourceNumber(figures[i * 2 + 1], [], `${label} ${fee} 比率`)],
      ])
    ) as Record<FeeField, number>;
    return { year: Number(year), month: Number(month), fundTaxId, fundTypeCode, companyName, fundName, ...fees };
  });
};
