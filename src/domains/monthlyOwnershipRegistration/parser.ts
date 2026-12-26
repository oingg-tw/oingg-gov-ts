import { MOI_NATIONAL_TOTAL, parseMoiMonthlyRows } from '@/adapters/moi/statistics';
import { countyCodeOf } from '@/shared/countyCodes';
import { parseSourceNumber } from '@/shared/parseSourceValue';

export type PropertyType = 'building' | 'land';

export interface MonthlyOwnershipRegistrationPoint {
  year: number; // 西元年
  month: number; // 1-12
  propertyType: PropertyType;
  countyCode: string;
  countyName: string;
  registrationType: string;
  registrationCount: number; // 建物是棟數，土地是筆數
  areaSqm: number;
}

const HEADERS: Record<PropertyType, string[]> = {
  building: ['建物所有權登記', '棟數_棟', '面積_平方公尺'],
  land: ['土地所有權登記', '筆數_筆', '面積_平方公尺'],
};
const FIRST = '所有權第一次登記';
const TRANSFERS: Record<string, string> = {
  買賣: 'sale',
  拍賣: 'auction',
  繼承: 'inheritance',
  贈與: 'gift',
  夫妻贈與: 'spousal_gift',
  徵收: 'expropriation',
  交換: 'exchange',
  共有物分割: 'partition',
  信託: 'trust',
  '法院判決、調解、和解': 'court_ruling',
  其他: 'other',
};
const ALL_ITEMS = '登記項目總計';
const ALL_TRANSFERS = '移轉登記';

// 2026-12-26 用 1999-01～2026-10 的完整檔核對過：每月全國加 22 縣市，每個地區 14 列（兩個合計、第一次登記、11 種移轉），
// "-" 是當月沒有，存 0。合計和全國不存，只拿來核對；面積有兩位小數，用百分之一平方公尺加，不受浮點誤差影響。
// 四萬多組核對只有 2023-09 金門縣土地的面積差 0.03 平方公尺（來源的尾差），所以筆數要完全相等，面積容許差 1 平方公尺。
export const parseMonthlyOwnershipRegistration = (csv: string, propertyType: PropertyType): MonthlyOwnershipRegistrationPoint[] => {
  const points: MonthlyOwnershipRegistrationPoint[] = [];
  const checks = new Map<string, [number, number]>();
  const add = (key: string, sign: 1 | -1, count: number, area: number) => {
    const [c, a] = checks.get(key) ?? [0, 0];
    checks.set(key, [c + sign * count, a + sign * Math.round(area * 100)]);
  };
  for (const { year, month, region, item, label, values } of parseMoiMonthlyRows(csv, HEADERS[propertyType])) {
    const [count, area] = values.map((v) => parseSourceNumber(v, ['-'], `內政部所有權登記 ${label}`) ?? 0) as [number, number];
    const at = `${year}-${month} ${region}`;
    add(`${year}-${month} ${item} 各縣市`, region === MOI_NATIONAL_TOTAL ? 1 : -1, count, area);
    if (item === ALL_ITEMS) add(`${at} 第一次登記加移轉`, 1, count, area);
    else if (item === ALL_TRANSFERS) {
      add(`${at} 第一次登記加移轉`, -1, count, area);
      add(`${at} 各種移轉`, 1, count, area);
    } else {
      const registrationType = item === FIRST ? 'first_registration' : TRANSFERS[item];
      if (!registrationType) throw new Error(`內政部所有權登記 ${label}：沒看過的登記項目，來源格式可能已變更。`);
      add(item === FIRST ? `${at} 第一次登記加移轉` : `${at} 各種移轉`, -1, count, area);
      if (region === MOI_NATIONAL_TOTAL) continue;
      const countyCode = countyCodeOf(region);
      if (!countyCode) throw new Error(`內政部所有權登記 ${label}：沒看過的縣市，來源格式可能已變更。`);
      points.push({ year, month, propertyType, countyCode, countyName: region, registrationType, registrationCount: count, areaSqm: area });
    }
  }
  for (const [key, [count, area]] of checks) {
    if (count !== 0 || Math.abs(area) > 100) throw new Error(`內政部${HEADERS[propertyType][0]} ${key}加起來不等於合計，欄位可能錯位。`);
  }
  return points;
};
