import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

export interface MonthlyEinvoiceSalesPoint {
  year: number; // 西元年
  month: number; // 1-12
  countyCode: string;
  countyName: string;
  einvoiceIndustryName: string;
  usesCarrier: boolean;
  invoiceCount: number;
  invoiceAmountNtd: number; // 新台幣元
}

const HEADER = '發票年月,縣市,縣市代號,行業別,載具類別,電子發票張數,電子發票金額';
const CARRIERS: Record<string, boolean> = { 使用載具: true, 無載具: false };

// 2026-12-26 用真實檔案核對過：2023-01 起，一個（月份、縣市、行業、有沒有用載具）一列，沒有重複。行業只有名稱、沒有代碼；
// 有一種是空白，來源沒說是什麼，存「（來源空白）」，不丟掉，不然加總會少。
export const parseMonthlyEinvoiceSales = (csv: string): MonthlyEinvoiceSalesPoint[] => {
  const [head, ...rows] = parseCsv(csv);
  if (head?.join(',') !== HEADER) throw new Error('消費通路電子發票的表頭欄位跟預期不符，格式可能已變更。');
  return rows.map((row) => {
    const [period = '', countyName, countyCode = '', industry = '', carrier = '', count, amount] = row;
    const label = `消費通路電子發票 ${row.slice(0, 5).join(' ')}`;
    const [, year, month] = /^(20\d{2})(0[1-9]|1[0-2])$/.exec(period) ?? [];
    const usesCarrier = CARRIERS[carrier];
    if (row.length !== 7 || !year || !countyName || !/^[A-Z]$/.test(countyCode) || usesCarrier === undefined) {
      throw new Error(`${label}：欄數、年月、縣市或載具類別跟預期不符，來源格式可能已變更。`);
    }
    return {
      year: Number(year),
      month: Number(month),
      countyCode,
      countyName,
      einvoiceIndustryName: industry.trim() || '（來源空白）',
      usesCarrier,
      invoiceCount: parseSourceNumber(count, [], `${label} 張數`)!,
      invoiceAmountNtd: parseSourceNumber(amount, [], `${label} 金額`)!,
    };
  });
};
