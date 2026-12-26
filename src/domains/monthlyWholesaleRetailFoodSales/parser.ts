import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

export interface MonthlyWholesaleRetailFoodSalesPoint {
  year: number; // 西元年
  month: number; // 1-12
  standardIndustryCode: string; // 45_46 批發業、47_48 零售業是合計，底下 3 碼、4 碼
  standardIndustryName: string;
  salesAmountThousandNtd: number;
}

const HEADER = '統計項目,行業代碼,行業別,資料期(民國年),統計值(金額),計量單位';

// 2026-12-26 用真實檔案核對過：38 個行業，1999-01 起每月一列、沒有缺值（電子購物從 2010-01 起）；零售各小類加總等於零售業。
export const parseMonthlyWholesaleRetailFoodSales = (csv: string): MonthlyWholesaleRetailFoodSalesPoint[] => {
  const [head, ...rows] = parseCsv(csv);
  if (head?.join(',') !== HEADER) throw new Error('批發零售餐飲營業額的表頭欄位跟預期不符，格式可能已變更。');
  return rows.map((row) => {
    const [item, code = '', name, period = '', amount, unit] = row;
    const label = `批發零售餐飲營業額 ${code} ${name} ${period}`;
    const [, rocYear, month] = /^(\d{3})(0[1-9]|1[0-2])$/.exec(period) ?? [];
    if (row.length !== 6 || item !== '營業額' || unit !== '千元' || !/^(\d{2}_\d{2}|\d{2,4})$/.test(code) || !name || !rocYear) {
      throw new Error(`${label}：項目、行業代碼、資料期或單位跟預期不符，來源格式可能已變更。`);
    }
    return {
      year: Number(rocYear) + 1911,
      month: Number(month),
      standardIndustryCode: code,
      standardIndustryName: name,
      salesAmountThousandNtd: parseSourceNumber(amount, [], label)!,
    };
  });
};
