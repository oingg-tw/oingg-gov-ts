import { MOI_NATIONAL_TOTAL, parseMoiMonthlyRows } from '@/adapters/moi/statistics';
import { countyCodeOf } from '@/shared/countyCodes';
import { parseSourceNumber } from '@/shared/parseSourceValue';

export interface MonthlyBuildingStartPoint {
  year: number; // 西元年
  month: number; // 1-12
  countyCode: string | null; // 不是縣市的兩個單位是 null
  countyName: string; // 22 縣市，加「國家公園」和「其他內政部指定特設主管建築機關」
  startCount: number; // 件數
  buildingCount: number; // 棟數
  floorAreaSqm: number;
  constructionCostThousandNtd: number;
}

const NON_COUNTIES = ['國家公園', '其他內政部指定特設主管建築機關'];
const HEADER = ['建築物開工統計', '件數(件)', '棟數(棟)', '總樓地板面積(平方公尺)', '工程造價(千元)'];

// 2026-12-26 用 2009-01～2026-10 的完整檔核對過：每月全國加 24 個單位，"-" 是當月沒有，存 0。全國不存，拿來核對加總。
export const parseMonthlyBuildingStart = (csv: string): MonthlyBuildingStartPoint[] => {
  const rest = new Map<string, number[]>();
  const points = parseMoiMonthlyRows(csv, HEADER).flatMap(({ year, month, region, label, values }) => {
    const numbers = values.map((v) => parseSourceNumber(v, ['-'], `內政部建築物開工 ${label}`) ?? 0) as [number, number, number, number];
    const key = `${year}-${month}`;
    const sign = region === MOI_NATIONAL_TOTAL ? 1 : -1;
    rest.set(key, numbers.map((n, i) => (rest.get(key)?.[i] ?? 0) + sign * n));
    const [startCount, buildingCount, floorAreaSqm, constructionCostThousandNtd] = numbers;
    if (region === MOI_NATIONAL_TOTAL) return [];
    const countyCode = countyCodeOf(region);
    if (!countyCode && !NON_COUNTIES.includes(region)) throw new Error(`內政部建築物開工 ${label}：沒看過的地區，來源格式可能已變更。`);
    return [{ year, month, countyCode, countyName: region, startCount, buildingCount, floorAreaSqm, constructionCostThousandNtd }];
  });
  for (const [key, numbers] of rest) {
    if (numbers.some((n) => n !== 0)) throw new Error(`內政部建築物開工 ${key}：各縣市加起來不等於全國合計。`);
  }
  return points;
};
