import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

export interface MonthlyLaborFundSectorWeightPoint {
  year: number; // 西元年
  month: number; // 1-12
  category: string; // 勞動部自己的分類，跟證交所類股不同（有「指數股票型基金」）
  laborPensionFundWeightPercent: number; // 新制勞退基金
  laborRetirementFundWeightPercent: number; // 舊制勞退基金
}

// 2026-12-23 用真實檔案核對過：只有最新一個月，27 個投資類別，兩欄各自加總 100。
export const parseMonthlyLaborFundSectorWeight = (csv: string): MonthlyLaborFundSectorWeightPoint[] => {
  const [head, ...rows] = parseCsv(csv);
  if (head?.join(',') !== '年月,投資類別,舊制勞工退休基金（百分比）,新制勞工退休基金（百分比）,備註') {
    throw new Error('勞動部勞退基金投資類別的表頭欄位跟預期不符，格式可能已變更。');
  }
  return rows.map(([period = '', name = '', oldFund, newFund]) => {
    const category = name.trim(); // 「建材營造 」後面有空白
    const label = `勞退基金投資類別 ${period} ${category}`;
    const [, year, month] = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(period) ?? [];
    if (!year || !category) throw new Error(`${label}：無法解析的年月，或缺類別名稱，來源格式可能已變更。`);
    return {
      year: Number(year),
      month: Number(month),
      category,
      laborPensionFundWeightPercent: parseSourceNumber(newFund, [], label)!,
      laborRetirementFundWeightPercent: parseSourceNumber(oldFund, [], label)!,
    };
  });
};
