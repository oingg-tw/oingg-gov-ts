import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

export interface MonthlyExportOrderPoint {
  year: number; // 西元年
  month: number; // 1-12
  amountMillionUsd: number; // 百萬美元
  amountMillionNtd: number; // 新台幣百萬元；來源單位是億元，乘 100
}

export interface MonthlyExportOrderByProductPoint {
  year: number; // 西元年
  month: number; // 1-12
  productCode: string; // 經濟部的兩碼貨品代碼
  productName: string; // 經濟部原文
  amountMillionUsd: number | null; // 百萬美元；null 是經濟部還沒單獨編這一類
}

const HEADER = '統計項目,資料期(民國年),統計值(美元),計量單位(美元),統計值(新台幣),計量單位(新台幣)';
const PRODUCT_HEADER = '統計項目,貨品別,資料期(民國年),統計值(金額),計量單位';

const parsePeriod = (period: string, label: string): { year: number; month: number } => {
  const [, rocYear, month] = /^(\d{3})(0[1-9]|1[0-2])$/.exec(period) ?? [];
  if (!rocYear) throw new Error(`${label} ${period}：無法解析的資料期，來源格式可能已變更。`);
  return { year: Number(rocYear) + 1911, month: Number(month) };
};

// 2026-12-22 用真實檔案核對過：六欄，1984-01（07301）起每月一列。單位逐列核對，來源換單位就丟錯。
export const parseMonthlyExportOrder = (csv: string): MonthlyExportOrderPoint[] => {
  const [head, ...rows] = parseCsv(csv);
  if (head?.join(',') !== HEADER) throw new Error('經濟部外銷訂單的表頭欄位跟預期不符，格式可能已變更。');
  return rows.map(([item, period = '', usd, usdUnit, ntd, ntdUnit]) => {
    if (item !== '外銷訂單金額' || usdUnit !== '百萬美元' || ntdUnit !== '新臺幣億元') {
      throw new Error(`經濟部外銷訂單 ${period}：項目或單位跟預期不符，來源格式可能已變更。`);
    }
    return {
      ...parsePeriod(period, '經濟部外銷訂單'),
      amountMillionUsd: parseSourceNumber(usd, [], `外銷訂單 ${period} 美元`)!,
      amountMillionNtd: parseSourceNumber(ntd, [], `外銷訂單 ${period} 新台幣`)! * 100,
    };
  });
};

// 一類一個檔，2026-12-26 用 11 個真實檔案核對過：五欄，都是 1984-01 起每月一列。貨品別和單位逐列核對。
// 來源的 0 是還沒單獨編這一類，存 null：只有礦產品有，到 2014-03 全是 0、2014-04 起才有值（海外生產比 62445 也從同一個月開始）。
export const parseMonthlyExportOrderByProduct = (csv: string, productCode: string, productName: string): MonthlyExportOrderByProductPoint[] => {
  const label = `經濟部外銷訂單 ${productName}`;
  const [head, ...rows] = parseCsv(csv);
  if (head?.join(',') !== PRODUCT_HEADER) throw new Error(`${label}：表頭欄位跟預期不符，格式可能已變更。`);
  return rows.map(([item, name, period = '', amount, unit]) => {
    if (item !== '外銷訂單金額_美元' || name !== productName || unit !== '百萬美元') {
      throw new Error(`${label} ${period}：項目、貨品別或單位跟預期不符，來源格式可能已變更。`);
    }
    return { ...parsePeriod(period, label), productCode, productName, amountMillionUsd: parseSourceNumber(amount, [], `${label} ${period}`) || null };
  });
};

type Version = Pick<MonthlyExportOrderByProductPoint, 'year' | 'month' | 'productCode' | 'amountMillionUsd'>;

/** 要新增的版本：還沒有這一格，或值跟最後一版不同。stored 是已存的全部版本，由舊到新（同一格後面的蓋掉前面的）。 */
export const newVersions = <T extends Version>(stored: Version[], fetched: T[]): T[] => {
  const key = (p: Version) => `${p.year}-${p.month}|${p.productCode}`;
  const latest = new Map(stored.map((p) => [key(p), p.amountMillionUsd]));
  return fetched.filter((p) => latest.get(key(p)) !== p.amountMillionUsd);
};
