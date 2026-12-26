import { MOI_NATIONAL_TOTAL, parseMoiMonthlyRows } from '@/adapters/moi/statistics';
import { parseSourceNumber } from '@/shared/parseSourceValue';

// 來源的用途欄，照順序
const BUILDING_USES = {
  '公共集會類(A類)': 'public_assembly',
  '商業類(B類)': 'commercial',
  '工業、倉儲類(C類)': 'industrial_warehouse',
  '休閒、文教類(D類)': 'leisure_education',
  '宗教、殯葬類(E類)': 'religious_funeral',
  '衛生、福利、更生類(F類)': 'health_welfare',
  '辦公、服務類(G類)': 'office_service',
  '住宿類(H類)/宿舍安養': 'dormitory',
  '住宿類(H類)/住宅': 'residential',
  '危險物品類(I類)': 'hazardous_goods',
  '其他(含農業設施)': 'other',
} as const;
const USE_NAMES = Object.keys(BUILDING_USES) as (keyof typeof BUILDING_USES)[];
const MEASURES = ['件數(件)', '總樓地板面積(平方公尺)', '工程造價(千元)']; // 每個後面跟著 11 個用途
const BLOCK = USE_NAMES.length + 1;
const TITLES = { construction: '建造執照統計', occupancy: '使用執照統計' } as const;

export type PermitType = keyof typeof TITLES;
export interface MonthlyBuildingPermitPoint {
  year: number; // 西元年
  month: number; // 1-12
  permitType: PermitType;
  countyName: string;
  buildingUse: (typeof BUILDING_USES)[keyof typeof BUILDING_USES];
  permitCount: number;
  floorAreaSqm: number;
  constructionCostThousandNtd: number | null; // null 是有執照但來源沒給造價
}

// 2026-12-23 用 2006-01～2026-10 的完整檔核對過：25 個地區、每列 3 × 12 欄；三個數字都是 "-" 是當月沒有，存 0；
// 有件數有面積、造價是 "-" 是來源沒給（2006 年的「其他」整年、之後零星幾格），存 null。
// 全國整列都是 "-" 是那個月還沒公布（來源會先把整年的月份列出來，2026-12-26 看到 11、12 月），整個月不收。
// 全國、用途合計不存，拿來核對：各縣市加總要等於全國，各用途加總要等於合計，不等就丟錯。
export const parseMonthlyBuildingPermit = (csv: string, permitType: PermitType): MonthlyBuildingPermitPoint[] => {
  const title = TITLES[permitType];
  const rows = parseMoiMonthlyRows(csv, [title, ...MEASURES.flatMap((m) => [m, ...USE_NAMES])]);
  const national = new Map<string, { expected: number[]; sum: number[] }>();
  const unpublished = new Set<string>();
  const points: MonthlyBuildingPermitPoint[] = [];

  for (const { year, month, region, item, label, values } of rows) {
    if (item) throw new Error(`內政部${title} ${label}：多了一層分類，來源格式可能已變更。`);
    const numbers = values.map((v, i) => parseSourceNumber(v, ['-'], `內政部${title} ${label} 第 ${i + 2} 欄`));
    const key = `${year}-${month}`;
    if (region === MOI_NATIONAL_TOTAL) {
      if (numbers.every((n) => n === null)) unpublished.add(key);
      national.set(key, { expected: numbers.map((n) => n ?? 0), sum: numbers.map(() => 0) });
      continue;
    }
    const total = national.get(key);
    if (!total) throw new Error(`內政部${title} ${label}：前面沒有全國合計列，來源格式可能已變更。`);
    numbers.forEach((n, i) => (total.sum[i]! += n ?? 0));

    const uses = USE_NAMES.map((name, i): MonthlyBuildingPermitPoint => {
      const [count, area, cost] = MEASURES.map((_, m) => numbers[m * BLOCK + i + 1]!) as [number | null, number | null, number | null];
      const none = count === null && area === null && cost === null;
      if (!none && (count === null || area === null)) throw new Error(`內政部${title} ${label} ${name}：件數和面積只有一個有值，來源格式可能已變更。`);
      return {
        year,
        month,
        permitType,
        countyName: region,
        buildingUse: BUILDING_USES[name],
        permitCount: count ?? 0,
        floorAreaSqm: area ?? 0,
        constructionCostThousandNtd: none ? 0 : cost,
      };
    });
    const sums = [
      uses.reduce((n, u) => n + u.permitCount, 0),
      uses.reduce((n, u) => n + u.floorAreaSqm, 0),
      uses.some((u) => u.constructionCostThousandNtd === null) ? null : uses.reduce((n, u) => n + u.constructionCostThousandNtd!, 0),
    ];
    sums.forEach((sum, m) => {
      if (sum !== null && sum !== (numbers[m * BLOCK] ?? 0)) throw new Error(`內政部${title} ${label}：各用途的${MEASURES[m]}加起來不等於合計。`);
    });
    points.push(...uses);
  }

  for (const [key, { expected, sum }] of national) {
    if (expected.some((n, i) => n !== sum[i])) throw new Error(`內政部${title} ${key}：各縣市加起來不等於全國合計。`);
  }
  return points.filter((p) => !unpublished.has(`${p.year}-${p.month}`));
};
