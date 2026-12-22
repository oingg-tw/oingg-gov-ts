import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

export interface MonthlyPurchasingManagersIndexPoint {
  year: number; // 西元年
  month: number; // 1-12
  manufacturingPmi: number; // 製造業採購經理人指數
  nonManufacturingNmi: number | null; // 非製造業經理人指數，比 PMI 晚開始
}

// 2026-12-22 用真實檔案核對過：三欄，2012-07 起，NMI 還沒開始的月份是「-」。
export const parseMonthlyPurchasingManagersIndex = (csv: string): MonthlyPurchasingManagersIndexPoint[] => {
  const [head, ...rows] = parseCsv(csv);
  if (head?.join(',') !== 'Date,PMI,NMI') throw new Error('國發會採購經理人指數的表頭欄位跟預期不符，格式可能已變更。');
  return rows.map(([date = '', pmi, nmi]) => {
    const [, year, month] = /^(\d{4})(0[1-9]|1[0-2])$/.exec(date) ?? [];
    if (!year) throw new Error(`國發會採購經理人指數：無法解析的年月「${date}」，來源格式可能已變更。`);
    return {
      year: Number(year),
      month: Number(month),
      manufacturingPmi: parseSourceNumber(pmi, [], `採購經理人指數 ${date} PMI`)!,
      nonManufacturingNmi: parseSourceNumber(nmi, ['-'], `採購經理人指數 ${date} NMI`),
    };
  });
};
