import { countyCodeOf } from '@/shared/countyCodes';
import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';
import { rocDate } from '@/shared/rocDate';

export interface AnnualVillageIncomePoint {
  year: number; // 西元年，所得年度
  countyCode: string;
  countyName: string;
  townshipName: string;
  villageName: string; // 「合計」是整個鄉鎮市區，「其他」是對不到村里的
  taxUnitCount: number;
  totalIncomeThousandNtd: number;
  averageIncomeThousandNtd: number;
  medianIncomeThousandNtd: number;
  p25IncomeThousandNtd: number;
  p75IncomeThousandNtd: number;
}

const VILLAGE_HEADER = /^(鄉鎮市區|縣市別),村里,納稅單位\(戶\),綜合所得總額,平均數,中位數,第一分位數,第三分位數,標準差,變異係數$/;

// 2026-12-26 用 2012～2023 年 12 個檔核對過：村里不重複、沒有缺值。變異係數算得出來、標準差用不到，不收。
export const parseVillageIncome = (csv: string, year: number): AnnualVillageIncomePoint[] => {
  const [head, ...rows] = parseCsv(csv);
  if (!VILLAGE_HEADER.test(head?.join(',') ?? '')) throw new Error(`財政資訊中心 ${year} 年村里所得的表頭欄位跟預期不符，格式可能已變更。`);
  return rows.map((row) => {
    const [region = '', villageName = ''] = row;
    const label = `財政資訊中心 ${year} 年村里所得 ${region}${villageName}`;
    const [, countyName = '', townshipName] = /^(.{2}[縣市])(.+)$/.exec(region) ?? [];
    const countyCode = countyCodeOf(countyName);
    if (row.length !== 10 || !countyCode || !townshipName || !villageName) throw new Error(`${label}：欄數或地區名稱跟預期不符，來源格式可能已變更。`);
    const n = (i: number) => parseSourceNumber(row[i], [], `${label} 第 ${i + 1} 欄`)!;
    return {
      year,
      countyCode,
      countyName,
      townshipName,
      villageName,
      taxUnitCount: n(2),
      totalIncomeThousandNtd: n(3),
      averageIncomeThousandNtd: n(4),
      medianIncomeThousandNtd: n(5),
      p25IncomeThousandNtd: n(6),
      p75IncomeThousandNtd: n(7),
    };
  });
};

export type IncomeTaxGroupType = 'income_ventile' | 'net_income_bracket' | 'age';
export interface AnnualIncomeTaxByGroupPoint {
  year: number; // 西元年，所得年度
  groupType: IncomeTaxGroupType;
  groupOrder: number; // 由低到高 1、2、3…
  groupKey: string;
  netIncomeFromNtd: number | null; // 只有 net_income_bracket 有
  netIncomeToNtd: number | null;
  taxUnitCount: number;
  grossIncomeThousandNtd: number;
  netIncomeThousandNtd: number;
  taxPayableThousandNtd: number;
  averageTaxRatePercent: number;
  effectiveTaxRatePercent: number;
}

const GROUP_FILES: Record<IncomeTaxGroupType, { header: string; columns: [count: number, gross: number, net: number, tax: number, average: number, effective: number] }> = {
  income_ventile: { header: '分位別,納稅單位,綜合所得總額,所得淨額金額,所得淨額百分比,應納稅額金額,應納稅額百分比,稅後所得金額,稅後所得百分比,平均稅率,有效稅率', columns: [1, 2, 3, 5, 9, 10] },
  net_income_bracket: { header: '級距：萬元,納稅單位,綜合所得總額,所得淨額金額,所得淨額百分比,應納稅額金額,應納稅額百分比,稅後所得金額,稅後所得百分比,平均稅率,有效稅率', columns: [1, 2, 3, 5, 9, 10] },
  age: { header: '年齡組別,納稅單位戶數,納稅單位百分比,綜合所得總額金額,綜合所得總額百分比,總扣除額金額,總扣除額百分比,所得淨額金額,所得淨額百分比,應納稅額金額,應納稅額百分比,平均稅率,有效稅率', columns: [1, 3, 7, 9, 11, 12] },
};

const groupKeyOf = (groupType: IncomeTaxGroupType, name: string, order: number): { groupKey: string; from: number | null; to: number | null } | null => {
  if (groupType === 'income_ventile') {
    // 2017 年寫「第一分位」，其他年寫「第1分位」，都是由低到高，用列序
    return /^第.+分位$/.test(name) ? { groupKey: `ventile_${order}`, from: null, to: null } : null;
  }
  if (groupType === 'age') {
    if (name === '其他') return { groupKey: 'other', from: null, to: null };
    const [, under, from, to, over] = /^(?:(\d+)歲以下|(\d+)歲-(\d+)歲|(\d+)歲以上)$/.exec(name) ?? [];
    const groupKey = under ? `age_${under}_under` : over ? `age_${over}_over` : from ? `age_${from}_${to}` : null;
    return groupKey ? { groupKey, from: null, to: null } : null;
  }
  if (name === 'NET=0') return { groupKey: 'no_taxable_income', from: 0, to: 0 };
  const [, from, to, over] = /^(?:(\d+)-(\d+)|(\d+)以上)$/.exec(name) ?? [];
  if (!(from ?? over)) return null;
  const ntd = (tenThousands: string) => Number(tenThousands) * 10_000; // 來源級距單位是萬元
  return over ? { groupKey: `${ntd(over)}_over`, from: ntd(over), to: null } : { groupKey: `${ntd(from!)}_${ntd(to!)}`, from: ntd(from!), to: ntd(to!) };
};

export const parseIncomeTaxByGroup = (csv: string, year: number, groupType: IncomeTaxGroupType): AnnualIncomeTaxByGroupPoint[] => {
  const { header, columns } = GROUP_FILES[groupType];
  const [head, ...rows] = parseCsv(csv);
  const name = `財政資訊中心 ${year} 年綜所稅 ${groupType}`;
  if (head?.map((h) => h.trim()).join(',') !== header) throw new Error(`${name} 的表頭欄位跟預期不符，格式可能已變更。`);
  const points = rows.map((row, i) => {
    const label = `${name} ${row[0]}`;
    const [taxUnitCount, gross, net, tax, average, effective] = columns.map((c) => parseSourceNumber(row[c], [], `${label} 第 ${c + 1} 欄`)!) as [number, number, number, number, number, number];
    return { label, name: row[0]!.trim(), order: i + 1, taxUnitCount, gross, net, tax, average, effective };
  });
  const total = points.pop();
  const count = points.reduce((sum, p) => sum + p.taxUnitCount, 0);
  if (total?.name !== '合計' || Math.abs(total.taxUnitCount - count) > 5) throw new Error(`${name}：最後一列不是合計，或各組戶數加起來是 ${count}、合計是 ${total?.taxUnitCount}。`);
  if (groupType === 'income_ventile' && points.length !== 20) throw new Error(`${name}：有 ${points.length} 個分位（預期 20）。`);
  return points.map((p) => {
    const key = groupKeyOf(groupType, p.name, p.order);
    if (!key) throw new Error(`${p.label}：看不懂的分組，來源格式可能已變更。`);
    return {
      year,
      groupType,
      groupOrder: p.order,
      groupKey: key.groupKey,
      netIncomeFromNtd: key.from,
      netIncomeToNtd: key.to,
      taxUnitCount: p.taxUnitCount,
      grossIncomeThousandNtd: p.gross,
      netIncomeThousandNtd: p.net,
      taxPayableThousandNtd: p.tax,
      averageTaxRatePercent: p.average,
      effectiveTaxRatePercent: p.effective,
    };
  });
};

export interface EstateGiftTaxBracketPoint {
  taxType: 'estate_tax' | 'gift_tax';
  effectiveFrom: Date;
  effectiveTo: Date | null; // null 是現在還適用
  bracketOrder: number;
  netAmountFromNtd: number;
  netAmountToNtd: number | null; // null 是沒有上限
  taxRatePercent: number;
  exemptionNtd: number;
  householdGoodsExclusionNtd: number | null; // 以下八欄只有遺產稅
  occupationalToolsExclusionNtd: number | null;
  spouseDeductionNtd: number | null;
  childDeductionNtd: number | null;
  parentDeductionNtd: number | null;
  disabilityDeductionNtd: number | null;
  dependentRelativeDeductionNtd: number | null;
  funeralDeductionNtd: number | null;
}

const ESTATE_HEADER =
  '項目,適用期間,免稅額,不計入遺產總額之金額 - 被繼承人日常生活必需之器具及用具,不計入遺產總額之金額 - 被繼承人職業上之工具,遺產稅扣除額 - 配偶扣除額,遺產稅扣除額 - 直系血親卑親屬扣除額,遺產稅扣除額 - 父母扣除額,遺產稅扣除額 - 重度以上身心障礙特別扣除額,遺產稅扣除額 - 受被繼承人扶養之兄弟姊妹，祖父母扣除額,遺產稅扣除額 - 喪葬費扣除額,稅率,遺產或贈與淨額下限,遺產或贈與淨額上限';
const ESTATE_TAX_TYPES: Record<string, EstateGiftTaxBracketPoint['taxType']> = {
  '遺產稅-扣免額、課稅級距金額及稅率': 'estate_tax',
  '贈與稅-扣免額、課稅級距金額及稅率': 'gift_tax',
};

// 「84年度~94年度(…)」「98年1月23日~102年度(…)」「114年1月1日起(…)」，括號裡是哪一年公告的
const parseTaxPeriod = (text: string, label: string): { effectiveFrom: Date; effectiveTo: Date | null } => {
  const point = (part: string, end: boolean): Date | null => {
    const [, wholeYear, y, m, d] = /^(?:(\d{2,3})年度|(\d{2,3})年(\d{1,2})月(\d{1,2})日)$/.exec(part) ?? [];
    if (wholeYear) return end ? rocDate(wholeYear, 12, 31) : rocDate(wholeYear, 1, 1);
    return y && m && d ? rocDate(y, m, d) : null;
  };
  const range = text.replace(/\(.*\)$/, '');
  const open = range.endsWith('起');
  const [first = '', last] = open ? [range.slice(0, -1)] : range.split('~');
  const effectiveFrom = point(first, false);
  const effectiveTo = open ? null : point(last ?? first, true);
  if (!effectiveFrom || (!open && !effectiveTo)) throw new Error(`${label}：看不懂的適用期間「${text}」。`);
  return { effectiveFrom, effectiveTo };
};

export const parseEstateGiftTaxBracket = (csv: string): EstateGiftTaxBracketPoint[] => {
  const [head, ...rows] = parseCsv(csv);
  if (head?.join(',') !== ESTATE_HEADER) throw new Error('賦稅署遺產及贈與稅稅率的表頭欄位跟預期不符，格式可能已變更。');
  const orders = new Map<string, number>();
  return rows.map((row) => {
    const label = `賦稅署遺產及贈與稅稅率 ${row[0]} ${row[1]}`;
    const taxType = ESTATE_TAX_TYPES[row[0] ?? ''];
    if (!taxType || row.length !== head.length) throw new Error(`${label}：項目或欄數跟預期不符，來源格式可能已變更。`);
    const n = (i: number) => parseSourceNumber(row[i], [], `${label} 第 ${i + 1} 欄`)!;
    const estateOnly = (i: number) => (taxType === 'estate_tax' ? n(i) : null);
    const bracketOrder = (orders.get(label) ?? 0) + 1;
    orders.set(label, bracketOrder);
    return {
      taxType,
      ...parseTaxPeriod(row[1]!, label),
      bracketOrder,
      netAmountFromNtd: n(12),
      netAmountToNtd: parseSourceNumber(row[13], ['∞', '-'], `${label} 上限`),
      taxRatePercent: Number((n(11) * 100).toFixed(4)),
      exemptionNtd: n(2),
      householdGoodsExclusionNtd: estateOnly(3),
      occupationalToolsExclusionNtd: estateOnly(4),
      spouseDeductionNtd: estateOnly(5),
      childDeductionNtd: estateOnly(6),
      parentDeductionNtd: estateOnly(7),
      disabilityDeductionNtd: estateOnly(8),
      dependentRelativeDeductionNtd: estateOnly(9),
      funeralDeductionNtd: estateOnly(10),
    };
  });
};

export type PropertyTaxType = 'house_tax' | 'land_value_tax' | 'land_value_increment_tax' | 'deed_tax';
export interface PropertyTaxRatePoint {
  taxType: PropertyTaxType;
  effectiveFrom: Date;
  effectiveTo: Date | null; // null 是現在還適用
  itemOrder: number;
  itemName: string; // 來源原文
  minRatePercent: number;
  maxRatePercent: number;
}

// 四個檔欄位各自不同，適用期間寫在表頭。修法時表頭會變，核對失敗丟錯，來這裡加一段期間。
interface RateFile {
  header: string;
  nameColumn: number;
  periods: { from: Date; to: Date | null; min: number; max: number }[];
}
const RATE_FILES: Record<PropertyTaxType, RateFile> = {
  house_tax: {
    header: '房屋使用情形,稅率下限(103年6月6日至113年6月30日),稅率上限(103年6月6日至113年6月30日),稅率下限(113年7月1日起),稅率上限(113年7月1日起)',
    nameColumn: 0,
    periods: [
      { from: rocDate(103, 6, 6), to: rocDate(113, 6, 30), min: 1, max: 2 },
      { from: rocDate(113, 7, 1), to: null, min: 3, max: 4 },
    ],
  },
  land_value_tax: { header: '項次,課徵標的(78.11.1~),稅率,依據,備註', nameColumn: 1, periods: [{ from: rocDate(78, 11, 1), to: null, min: 2, max: 2 }] },
  land_value_increment_tax: {
    header: '序號,課徵標的,稅率(66年7月14日至94年1月31日),稅率(94年2月1日迄今),依據',
    nameColumn: 1,
    periods: [
      { from: rocDate(66, 7, 14), to: rocDate(94, 1, 31), min: 2, max: 2 },
      { from: rocDate(94, 2, 1), to: null, min: 3, max: 3 },
    ],
  },
  deed_tax: {
    header: '序號,種類,稅率(57年1月1日至88年1月28日),稅率(88年1月29日至88年7月16日),稅率(88年7月17日起)',
    nameColumn: 1,
    periods: [
      { from: rocDate(57, 1, 1), to: rocDate(88, 1, 28), min: 2, max: 2 },
      { from: rocDate(88, 1, 29), to: rocDate(88, 7, 16), min: 3, max: 3 },
      { from: rocDate(88, 7, 17), to: null, min: 4, max: 4 },
    ],
  },
};

export const parsePropertyTaxRate = (csv: string, taxType: PropertyTaxType): PropertyTaxRatePoint[] => {
  const { header, nameColumn, periods } = RATE_FILES[taxType];
  const [head, ...rows] = parseCsv(csv);
  if (head?.join(',') !== header) throw new Error(`賦稅署 ${taxType} 稅率的表頭跟預期不符，可能修法了，要補一段適用期間。`);
  return rows.flatMap((row, i) => {
    const itemName = row[nameColumn]?.trim();
    if (!itemName) throw new Error(`賦稅署 ${taxType} 稅率第 ${i + 1} 列沒有名稱。`);
    const percent = (c: number) => Number((parseSourceNumber(row[c], [], `賦稅署 ${taxType} ${itemName} 第 ${c + 1} 欄`)! * 100).toFixed(4));
    return periods.map((p) => ({ taxType, effectiveFrom: p.from, effectiveTo: p.to, itemOrder: i + 1, itemName, minRatePercent: percent(p.min), maxRatePercent: percent(p.max) }));
  });
};
