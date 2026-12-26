import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

export type HouseholdGroupType = 'family_type' | 'income_quintile';
export interface AnnualHouseholdFinancePoint {
  year: number; // 西元年
  groupType: HouseholdGroupType;
  groupKey: string;
  disposableIncomeNtd: number;
  consumptionNtd: number;
  nonConsumptionNtd: number;
  savingsNtd: number;
}

const GROUPS: Record<HouseholdGroupType, [name: string, groupKey: string][]> = {
  family_type: [
    ['臺灣地區', 'all'],
    ['單人家庭', 'single_person'],
    ['夫婦家庭', 'couple'],
    ['單親家庭', 'single_parent'],
    ['核心家庭', 'nuclear'],
    ['祖孫家庭', 'grandparent'],
    ['三代家庭', 'three_generation'],
    ['其他家庭', 'other'],
  ],
  income_quintile: [
    ['最低所得組', 'quintile_1'],
    ['次低所得組', 'quintile_2'],
    ['中間所得組', 'quintile_3'],
    ['次高所得組', 'quintile_4'],
    ['最高所得組', 'quintile_5'],
  ],
};

export interface HouseholdFinanceFiles {
  disposableIncome: string;
  consumption: string;
  nonConsumption: string;
  savings: string;
}

// 一個檔一種金額，欄是分組、列是年。年報每年重編檔名和欄名長短，所以用「欄名裡有沒有分組名稱」對，不比整個表頭。
const readTable = (csv: string, groupType: HouseholdGroupType, measure: string): Map<string, number> => {
  const [head = [], ...rows] = parseCsv(csv);
  const label = `家庭收支調查 ${groupType} ${measure}`;
  const columns = GROUPS[groupType].map(([name, groupKey]) => {
    const matches = head.flatMap((h, i) => (h.includes(name) ? [i] : []));
    if (matches.length !== 1) throw new Error(`${label}：表頭裡「${name}」有 ${matches.length} 欄（預期 1），格式可能已變更。`);
    return { groupKey, index: matches[0]! };
  });
  if (head[0] !== '年' || !head.slice(1).every((h) => h.endsWith('-元'))) throw new Error(`${label}：第一欄不是年，或單位不是元，格式可能已變更。`);
  const table = new Map<string, number>();
  for (const row of rows) {
    const year = row[0] ?? '';
    if (!/^(19|20)\d{2}$/.test(year)) throw new Error(`${label}：看不懂的年「${year}」。`);
    for (const { groupKey, index } of columns) table.set(`${year} ${groupKey}`, parseSourceNumber(row[index], [], `${label} ${year} ${groupKey}`)!);
  }
  return table;
};

// 2026-12-26 用真實檔案核對過：1998 年起，四種金額的年份和分組相同，可支配所得減消費支出等於儲蓄（差 1 元是四捨五入）。
export const parseHouseholdFinance = (files: HouseholdFinanceFiles, groupType: HouseholdGroupType): AnnualHouseholdFinancePoint[] => {
  const income = readTable(files.disposableIncome, groupType, '可支配所得');
  const others = {
    consumptionNtd: readTable(files.consumption, groupType, '消費支出'),
    nonConsumptionNtd: readTable(files.nonConsumption, groupType, '非消費支出'),
    savingsNtd: readTable(files.savings, groupType, '儲蓄'),
  };
  return [...income].map(([key, disposableIncomeNtd]) => {
    const [year, groupKey] = key.split(' ') as [string, string];
    const [consumptionNtd, nonConsumptionNtd, savingsNtd] = [others.consumptionNtd.get(key), others.nonConsumptionNtd.get(key), others.savingsNtd.get(key)];
    if (consumptionNtd === undefined || nonConsumptionNtd === undefined || savingsNtd === undefined || Math.abs(disposableIncomeNtd - consumptionNtd - savingsNtd) > 2) {
      throw new Error(`家庭收支調查 ${groupType} ${key}：四個檔的年份對不起來，或可支配所得減消費支出不等於儲蓄，可能只更新了一部分。`);
    }
    return { year: Number(year), groupType, groupKey, disposableIncomeNtd, consumptionNtd, nonConsumptionNtd, savingsNtd };
  });
};

export interface AnnualHouseholdSpendingSharePoint {
  year: number;
  spendingCategory: string;
  sharePercent: number;
}

const SPENDING_CATEGORIES: Record<string, string> = {
  '食品飲料及菸草-百分比': 'food_beverage_tobacco',
  '衣著鞋襪類-百分比': 'clothing_footwear',
  '住宅服務水電瓦斯及其他燃料-百分比': 'housing_utilities',
  '家具設備及家務維護-百分比': 'furnishings_household',
  '醫療保健-百分比': 'health',
  '交通及資通訊-百分比': 'transport_communication',
  '休閒、運動、文化及教育-百分比': 'recreation_education',
  '餐廳及住宿-百分比': 'restaurants_hotels',
  '保險及金融服務-百分比': 'insurance_finance',
  '其他-百分比': 'other',
};

export const parseHouseholdSpendingShare = (csv: string): AnnualHouseholdSpendingSharePoint[] => {
  const [head, ...rows] = parseCsv(csv);
  if (head?.join(',') !== ['年', '合計-百分比', ...Object.keys(SPENDING_CATEGORIES)].join(',')) throw new Error('家庭消費支出結構的表頭欄位跟預期不符，格式可能已變更。');
  return rows.flatMap(([year = '', total, ...values]) => {
    const label = `家庭消費支出結構 ${year}`;
    const points = Object.values(SPENDING_CATEGORIES).map((spendingCategory, i) => ({ year: Number(year), spendingCategory, sharePercent: parseSourceNumber(values[i], [], `${label} ${spendingCategory}`)! }));
    const sum = points.reduce((s, p) => s + p.sharePercent, 0);
    if (!/^(19|20)\d{2}$/.test(year) || total !== '100' || Math.abs(sum - 100) > 0.2) throw new Error(`${label}：年看不懂，或各類加起來是 ${sum.toFixed(2)}%，欄位可能錯位。`);
    return points;
  });
};
