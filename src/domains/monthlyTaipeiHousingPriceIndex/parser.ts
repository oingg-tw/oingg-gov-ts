import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

export interface MonthlyTaipeiHousingPriceIndexPoint {
  year: number; // 西元年
  month: number; // 1-12
  housingType: string;
  indexValue: number;
  standardTotalPriceNtd: number; // 標準住宅總價，元；來源是萬元
  standardUnitPriceNtdPerPing: number; // 標準住宅單價，元／坪；來源是萬元／坪
}

const HEADER =
  '住宅價格月指數類別,期別,月指數,季移動平均數,半年移動平均數,月指數變動率,季移動平均數變動率,半年移動平均數變動率,標準住宅總價（新台幣萬元）,標準住宅單價（新台幣萬元每坪）';
const HOUSING_TYPES: Record<string, string> = { 全市: 'all', 全市公寓: 'walk_up', 全市大樓: 'high_rise', 全市小宅: 'small_unit' };

// 2026-12-26 用真實檔案核對過：四類各從 2012-08 起每月一列，沒有缺值。移動平均和變動率從月指數算得出來，不收。
export const parseMonthlyTaipeiHousingPriceIndex = (csv: string): MonthlyTaipeiHousingPriceIndexPoint[] => {
  const [head, ...rows] = parseCsv(csv);
  if (head?.map((h) => h.trim()).join(',') !== HEADER) throw new Error('臺北市住宅價格月指數的表頭欄位跟預期不符，格式可能已變更。');
  return rows.map((row) => {
    const [type = '', period = '', index] = row;
    const label = `臺北市住宅價格月指數 ${type} ${period}`;
    const [, rocYear, month] = /^(\d{3})\/(0[1-9]|1[0-2])$/.exec(period.trim()) ?? [];
    const housingType = HOUSING_TYPES[type.trim()];
    if (row.length !== 10 || !rocYear || !housingType) throw new Error(`${label}：欄數、期別或類別跟預期不符，來源格式可能已變更。`);
    return {
      year: Number(rocYear) + 1911,
      month: Number(month),
      housingType,
      indexValue: parseSourceNumber(index, [], `${label} 月指數`)!,
      // 來源最多兩位小數，乘完是整數；round 只是消掉浮點誤差
      standardTotalPriceNtd: Math.round(parseSourceNumber(row[8], [], `${label} 標準住宅總價`)! * 10_000),
      standardUnitPriceNtdPerPing: Math.round(parseSourceNumber(row[9], [], `${label} 標準住宅單價`)! * 10_000),
    };
  });
};
