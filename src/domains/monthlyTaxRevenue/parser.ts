import { countyCodeOf } from '@/shared/countyCodes';
import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

export interface MonthlyTaxRevenuePoint {
  year: number; // 西元年
  month: number; // 1-12
  regionName: string; // 22 縣市，加「其他」（關稅等不分縣市的）
  countyCode: string | null;
  taxItem: string;
  amountThousandNtd: number; // 退稅多過徵起時是負的
}

// 只收各稅目，小計和「未指定用途／撥入長照基金」這種拆分不收
const TAX_ITEMS: Record<string, string> = {
  總計: 'total',
  關稅: 'customs_duty',
  營利事業所得稅: 'corporate_income_tax',
  綜合所得稅: 'individual_income_tax',
  遺產稅: 'estate_tax',
  贈與稅: 'gift_tax',
  貨物稅: 'commodity_tax',
  證券交易稅: 'securities_transaction_tax',
  期貨交易稅: 'futures_transaction_tax',
  菸酒稅: 'tobacco_alcohol_tax',
  特種貨物及勞務稅: 'luxury_tax',
  營業稅: 'business_tax',
  地價稅: 'land_value_tax',
  土地增值稅: 'land_value_increment_tax',
  房屋稅: 'house_tax',
  使用牌照稅: 'vehicle_license_tax',
  契稅: 'deed_tax',
  印花稅: 'stamp_tax',
  娛樂稅: 'amusement_tax',
  房地合一稅合計: 'real_estate_income_tax',
  '房地合一稅(營利事業)': 'real_estate_income_tax_corporate',
  '房地合一稅(個人)': 'real_estate_income_tax_individual',
};
const NOT_APPLICABLE = '－';
// 2003-10 這四項的分區數字加起來是全國的 1.3～2.6 倍（其他稅目都對），是來源錯，分區不收
const BAD_REGIONS = new Set(['total', 'commodity_tax', 'tobacco_alcohol_tax', 'business_tax'].map((item) => `2003-10 ${item}`));
const TOLERANCE_THOUSAND_NTD = 5_000; // 2001 年有兩個月的總計差兩百多萬元

// 2026-12-26 用 2001-01～2026-11 的完整檔核對過：每月全國、22 縣市（六都寫「(改制後)」，改制前也補好了）、改制前的舊縣市、其他。
// 另有全年和今年累計（「115年 (1~11月)」）的列，月資料加起來就是，不收。「－」是沒有這個稅目，不存列；全國只拿來核對，改制前的舊縣市跟改制後重複，不收。
export const parseMonthlyTaxRevenue = (csv: string): MonthlyTaxRevenuePoint[] => {
  const [head = [], ...rows] = parseCsv(csv);
  const columns = Object.entries(TAX_ITEMS).map(([name, taxItem]) => ({ taxItem, index: head.indexOf(name) }));
  if (head[0] !== '地區別' || columns.some((c) => c.index < 0)) throw new Error('財政部賦稅收入的表頭少了要用的稅目，格式可能已變更。');
  const checks = new Map<string, { national: number | null; regions: number }>();
  const points: MonthlyTaxRevenuePoint[] = [];
  for (const row of rows) {
    const [, rocYear, month, region = ''] = /^(\d{2,3})年(?: (\d{1,2})月| \(\d+~\d+月\))?\/ (.+)$/.exec(row[0] ?? '') ?? [];
    if (!rocYear || row.length !== head.length) throw new Error(`財政部賦稅收入有一列看不懂：「${row[0]}」（${row.length} 欄），來源格式可能已變更。`);
    if (!month || region.endsWith('(改制前)')) continue;
    const year = Number(rocYear) + 1911;
    const regionName = region.replace('(改制後)', '');
    const national = regionName === '總計';
    const countyCode = countyCodeOf(regionName);
    if (!countyCode && !national && regionName !== '其他') throw new Error(`財政部賦稅收入 ${row[0]}：沒看過的地區。`);
    for (const { taxItem, index } of columns) {
      const key = `${year}-${month} ${taxItem}`;
      const amount = parseSourceNumber(row[index], [NOT_APPLICABLE], `財政部賦稅收入 ${row[0]} ${taxItem}`);
      const check = checks.get(key) ?? { national: null, regions: 0 };
      if (national) check.national = amount ?? 0;
      else check.regions += amount ?? 0;
      checks.set(key, check);
      if (amount !== null && !national && !BAD_REGIONS.has(key)) points.push({ year, month: Number(month), regionName, countyCode, taxItem, amountThousandNtd: amount });
    }
  }
  for (const [key, { national, regions }] of checks) {
    if (BAD_REGIONS.has(key)) continue;
    if (national === null || Math.abs(national - regions) > TOLERANCE_THOUSAND_NTD) throw new Error(`財政部賦稅收入 ${key}：各地區加起來是 ${regions}，全國是 ${national}（千元）。`);
  }
  return points;
};
