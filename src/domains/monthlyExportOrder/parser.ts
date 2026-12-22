import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

export interface MonthlyExportOrderPoint {
  year: number; // 西元年
  month: number; // 1-12
  amountMillionUsd: number; // 百萬美元
  amountMillionNtd: number; // 新台幣百萬元；來源單位是億元，乘 100
}

const HEADER = '統計項目,資料期(民國年),統計值(美元),計量單位(美元),統計值(新台幣),計量單位(新台幣)';

// 2026-12-22 用真實檔案核對過：六欄，1984-01（07301）起每月一列。單位逐列核對，來源換單位就丟錯。
export const parseMonthlyExportOrder = (csv: string): MonthlyExportOrderPoint[] => {
  const [head, ...rows] = parseCsv(csv);
  if (head?.join(',') !== HEADER) throw new Error('經濟部外銷訂單的表頭欄位跟預期不符，格式可能已變更。');
  return rows.map(([item, period = '', usd, usdUnit, ntd, ntdUnit]) => {
    const [, rocYear, month] = /^(\d{3})(0[1-9]|1[0-2])$/.exec(period) ?? [];
    if (item !== '外銷訂單金額' || !rocYear || usdUnit !== '百萬美元' || ntdUnit !== '新臺幣億元') {
      throw new Error(`經濟部外銷訂單 ${period}：項目、資料期或單位跟預期不符，來源格式可能已變更。`);
    }
    return {
      year: Number(rocYear) + 1911,
      month: Number(month),
      amountMillionUsd: parseSourceNumber(usd, [], `外銷訂單 ${period} 美元`)!,
      amountMillionNtd: parseSourceNumber(ntd, [], `外銷訂單 ${period} 新台幣`)! * 100,
    };
  });
};
