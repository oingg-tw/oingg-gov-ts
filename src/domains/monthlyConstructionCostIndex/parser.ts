import { parseDgbasObsXml } from '@/adapters/dgbas/client';
import { parseSourceNumber } from '@/shared/parseSourceValue';

export interface MonthlyConstructionCostIndexPoint {
  year: number; // 西元年
  month: number; // 1-12
  itemCode: string; // gov 定的英文代碼，主計總處改名時不變
  itemName: string; // 官方名稱去掉編號和基期標註
  indexValue: number | null; // null 是那一項還沒開始編
  yoyChangePercent: number | null;
}

// 29 項的代碼。主計總處改名或新增項目時這裡對不到就丟錯；代碼一旦給出去就不改。
const ITEM_CODES: Readonly<Record<string, string>> = {
  營造工程總指數: 'total',
  '營造工程_材料類': 'materials',
  水泥及其製品類: 'materials_cement',
  砂石及級配類: 'materials_sand_gravel',
  磚瓦瓷類: 'materials_brick_tile_ceramic',
  金屬製品類: 'materials_metal',
  木材及其製品類: 'materials_wood',
  塑膠製品類: 'materials_plastic',
  油漆塗裝類: 'materials_paint',
  機電設備類: 'materials_mechanical_electrical',
  瀝青及其製品類: 'materials_asphalt',
  雜項類: 'materials_misc',
  '營造工程_勞務類': 'services',
  工資類: 'services_wages',
  機具設備租金類: 'services_equipment_rental',
  建築工程總指數: 'building',
  '建築工程_材料類': 'building_materials',
  '建築工程_勞務類': 'building_services',
  '建築工程_鋼筋混凝土工程總指數': 'building_reinforced_concrete',
  '建築工程_鋼骨鋼筋混凝土工程總指數': 'building_steel_reinforced_concrete',
  '建築工程_鋼骨構造工程總指數': 'building_steel_structure',
  土木工程總指數: 'civil',
  '土木工程_材料類': 'civil_materials',
  '土木工程_勞務類': 'civil_services',
  '土木工程_公路工程總指數': 'civil_highway',
  '土木工程_橋梁工程總指數': 'civil_bridge',
  '土木工程_下水道工程總指數': 'civil_sewerage',
  '土木工程_自來水工程總指數': 'civil_water_supply',
  '土木工程_治水工程總指數': 'civil_flood_control',
};

// 2026-12-23 用真實檔案核對過：29 項 × 1991-01～2026-11，每項每月各一個原始值和年增率，空字串是缺值。
// 名稱像「(一)水泥及其製品類(指數基期：民國110年=100)」，編號和基期都會變，去掉再比。
export const parseMonthlyConstructionCostIndex = (xml: string): MonthlyConstructionCostIndexPoint[] => {
  const points = new Map<string, MonthlyConstructionCostIndexPoint>();
  for (const { item, timePeriod, type, value } of parseDgbasObsXml(xml)) {
    const itemName = item.replace(/\(指數基期：[^)]*\)\s*$/, '').replace(/^(\([一二三四五六七八九十]+\)|[一二三四五六七八九十]+\.)/, '');
    const itemCode = ITEM_CODES[itemName];
    const [, year, month] = /^(\d{4})M(0[1-9]|1[0-2])$/.exec(timePeriod) ?? [];
    const label = `主計總處營造工程物價 ${timePeriod} ${item} ${type}`;
    if (!itemCode || !year || (type !== '原始值' && type !== '年增率(%)')) throw new Error(`${label}：沒看過的項目、期間或類型，來源格式可能已變更。`);
    const key = `${timePeriod}|${itemCode}`;
    const point = points.get(key) ?? { year: Number(year), month: Number(month), itemCode, itemName, indexValue: null, yoyChangePercent: null };
    points.set(key, point);
    point[type === '原始值' ? 'indexValue' : 'yoyChangePercent'] = parseSourceNumber(value, [''], label);
  }
  return [...points.values()];
};
