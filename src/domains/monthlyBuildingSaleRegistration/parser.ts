import { MOI_NATIONAL_TOTAL, parseMoiMonthlyRows } from '@/adapters/moi/statistics';
import { parseSourceNumber } from '@/shared/parseSourceValue';

export interface MonthlyBuildingSaleRegistrationPoint {
  year: number; // 西元年
  month: number; // 1-12
  countyName: string;
  buildingCount: number;
  floorAreaSqm: number;
}

const HEADER = ['建物所有權登記', '棟數_棟', '面積_平方公尺'];

// 2026-12-23 用 1999-01～2026-10 的完整檔核對過：每月全國加 22 縣市，"-" 是當月沒有，存 0。
// 全國不存，拿來核對各縣市的加總；面積有兩位小數，用分（百分之一平方公尺）加，不受浮點誤差影響。
export const parseMonthlyBuildingSaleRegistration = (csv: string): MonthlyBuildingSaleRegistrationPoint[] => {
  const national = new Map<string, { buildings: number; area: number }>();
  const points = parseMoiMonthlyRows(csv, HEADER).flatMap(({ year, month, region, item, label, values }) => {
    if (item !== '買賣') throw new Error(`內政部建物所有權登記 ${label}：登記項目不是買賣，來源格式可能已變更。`);
    const [buildingCount, floorAreaSqm] = values.map((v) => parseSourceNumber(v, ['-'], `內政部建物買賣登記 ${label}`) ?? 0) as [number, number];
    const key = `${year}-${month}`;
    const rest = national.get(key) ?? { buildings: 0, area: 0 };
    const sign = region === MOI_NATIONAL_TOTAL ? 1 : -1;
    national.set(key, { buildings: rest.buildings + sign * buildingCount, area: rest.area + sign * Math.round(floorAreaSqm * 100) });
    return region === MOI_NATIONAL_TOTAL ? [] : [{ year, month, countyName: region, buildingCount, floorAreaSqm }];
  });
  for (const [key, rest] of national) {
    if (rest.buildings !== 0 || rest.area !== 0) throw new Error(`內政部建物買賣登記 ${key}：各縣市加起來不等於全國合計。`);
  }
  return points;
};
