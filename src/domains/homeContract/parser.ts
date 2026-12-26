import { countyCodeOf } from '@/shared/countyCodes';
import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

// 聯徵中心的三個 CSV：TABLE_A 各縣市、TABLE_B 各縣市各建物類別的分位數（只有最新一季），TABLE_C 逐筆。單價都是萬元/坪。
export type BuildingType = 'total' | 'apartment' | 'studio' | 'townhouse' | 'elevator_building';
const BUILDING_TYPES: Record<string, BuildingType> = { 公寓: 'apartment', 套房: 'studio', 透天厝: 'townhouse', 電梯大廈: 'elevator_building' };

const UNIT = '[新台幣萬元/坪]';
const DECILES = [10, 20, 30, 40, 50, 60, 70, 80, 90].map((p) => `第${p}分位${UNIT}`).join(',');
const COUNTY_HEADER = `買賣契約年季,擔保品所在地,${DECILES},個數,平均數`;
const BUILDING_HEADER = `買賣契約年季,擔保品所在地,建物類別,${DECILES},個數,平均數`;
const CONTRACT_HEADER = `擔保品所在地,鄉鎮市區名稱,買賣契約年季,建物類別,契約單價${UNIT},建坪[坪],屋齡[年],含車位價格`;

const rowsOf = (csv: string, expected: string): string[][] => {
  const [header, ...rows] = parseCsv(csv);
  if (header?.join(',') !== expected) throw new Error(`買房契約單價：欄位名稱對不上（${header?.join(',')}），來源格式可能已變更。`);
  const bad = rows.find((row) => row.length !== header.length);
  if (bad) throw new Error(`買房契約單價：這一列的欄數不對（${bad.join(',')}）。`);
  return rows;
};
const parseQuarter = (raw: string) => {
  const match = /^(20\d{2})Q([1-4])$/.exec(raw);
  if (!match) throw new Error(`買房契約單價：看不懂的年季「${raw}」。`);
  return { year: Number(match[1]), quarter: Number(match[2]) };
};
const parseCounty = (raw: string) => {
  const countyName = raw.replace('台', '臺');
  const countyCode = countyCodeOf(countyName);
  if (!countyCode) throw new Error(`買房契約單價：沒看過的縣市「${raw}」。`);
  return { countyCode, countyName };
};
const parseBuilding = (raw: string): BuildingType => {
  const type = BUILDING_TYPES[raw];
  if (!type) throw new Error(`買房契約單價：沒看過的建物類別「${raw}」。`);
  return type;
};
const parsePrice = (raw: string | undefined): number => Math.round(parseSourceNumber(raw, [], '契約單價')! * 10_000);

export const parseHomeContractPrices = (countyCsv: string, buildingCsv: string) =>
  [
    ...rowsOf(countyCsv, COUNTY_HEADER).map(([quarter, county, ...figures]) => ({ quarter, county, buildingType: 'total' as const, figures })),
    ...rowsOf(buildingCsv, BUILDING_HEADER).map(([quarter, county, building, ...figures]) => ({ quarter, county, buildingType: parseBuilding(building!), figures })),
  ].map(({ quarter, county, buildingType, figures }) => {
    const [p10, p20, p30, p40, p50, p60, p70, p80, p90, count, average] = figures;
    return {
      ...parseQuarter(quarter!),
      ...parseCounty(county!),
      buildingType,
      p10PricePerPing: parsePrice(p10),
      p20PricePerPing: parsePrice(p20),
      p30PricePerPing: parsePrice(p30),
      p40PricePerPing: parsePrice(p40),
      medianPricePerPing: parsePrice(p50),
      p60PricePerPing: parsePrice(p60),
      p70PricePerPing: parsePrice(p70),
      p80PricePerPing: parsePrice(p80),
      p90PricePerPing: parsePrice(p90),
      averagePricePerPing: parsePrice(average),
      contractCount: parseSourceNumber(count, [], '個數')!,
    };
  });

export interface HomeContractPoint {
  year: number;
  quarter: number;
  countyCode: string;
  countyName: string;
  townshipName: string;
  buildingType: BuildingType;
  pricePerPing: number;
  floorAreaFromPing: number | null;
  floorAreaToPing: number | null;
  buildingAgeFromYears: number;
  buildingAgeToYears: number | null;
  includesParking: boolean;
  duplicateOrdinal: number;
}

const parseArea = (raw: string): [number | null, number | null] => {
  const match = /^(?:(\d+)~(\d+)|(\d+)以下|(\d+)以上)$/.exec(raw);
  if (!match) throw new Error(`買房契約單價：看不懂的建坪「${raw}」。`);
  const [, from, to, below, above] = match;
  return [from ?? above, to ?? below].map((v) => (v === undefined ? null : Number(v))) as [number | null, number | null];
};
const parseAge = (raw: string): [number, number | null] => {
  const match = /^屋齡(\d+)年(?:至(\d+)年|以上)$/.exec(raw);
  if (!match) throw new Error(`買房契約單價：看不懂的屋齡「${raw}」。`);
  return [Number(match[1]), match[2] === undefined ? null : Number(match[2])];
};

export const contractKey = (c: HomeContractPoint): string =>
  [c.year, c.quarter, c.countyCode, c.townshipName, c.buildingType, c.pricePerPing, c.floorAreaFromPing, c.floorAreaToPing, c.buildingAgeFromYears, c.buildingAgeToYears, c.includesParking, c.duplicateOrdinal].join('|');

/** 來源沒有編號，每一欄都相同的用 duplicateOrdinal 分開。 */
export const parseHomeContracts = (csv: string): HomeContractPoint[] => {
  const seen = new Map<string, number>();
  return rowsOf(csv, CONTRACT_HEADER).map((row) => {
    const [county, townshipName, quarter, building, price, area, age, parking] = row as [string, string, string, string, string, string, string, string];
    if (!townshipName || (parking !== '有' && parking !== '無')) throw new Error(`買房契約單價：這一列看不懂（${row.join(',')}）。`);
    const id = row.join(',');
    const duplicateOrdinal = (seen.get(id) ?? 0) + 1;
    seen.set(id, duplicateOrdinal);
    const [floorAreaFromPing, floorAreaToPing] = parseArea(area);
    const [buildingAgeFromYears, buildingAgeToYears] = parseAge(age);
    return {
      ...parseQuarter(quarter),
      ...parseCounty(county),
      townshipName,
      buildingType: parseBuilding(building),
      pricePerPing: parsePrice(price),
      floorAreaFromPing,
      floorAreaToPing,
      buildingAgeFromYears,
      buildingAgeToYears,
      includesParking: parking === '有',
      duplicateOrdinal,
    };
  });
};
