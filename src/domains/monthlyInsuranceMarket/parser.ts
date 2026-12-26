import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

export interface MonthlyInsuranceMarketPoint {
  year: number; // 西元年
  month: number; // 1-12
  insuranceType: 'life' | 'non_life';
  measure: 'premium' | 'claims';
  insuranceLine: string;
  amountMillionNtd: number;
}

const LIFE = ['individual_life', 'individual_health', 'individual_accident', 'individual_annuity', 'group_life', 'group_health', 'group_accident', 'group_annuity'];
const LIFE_HEADER =
  '年,月,總計_百萬元,年月增率,個人人壽保險_百萬元,個人健康保險_百萬元,個人傷害保險_百萬元,個人年金保險_百萬元,團體人壽保險_百萬元,團體健康保險_百萬元,團體傷害保險_百萬元,團體年金保險_百萬元,公告日期';
const PROPERTY_SUBTOTAL = 'other_property_subtotal'; // 工程險以後六項的小計，只拿來核對
const NON_LIFE = ['fire', 'marine', 'auto', 'aviation', PROPERTY_SUBTOTAL, 'engineering', 'liability', 'credit_guarantee', 'accident', 'health', 'other'];

const FILES: Record<`${MonthlyInsuranceMarketPoint['insuranceType']} ${MonthlyInsuranceMarketPoint['measure']}`, { header: string; lines: string[] }> = {
  'life premium': { header: LIFE_HEADER, lines: LIFE },
  'life claims': { header: LIFE_HEADER, lines: LIFE },
  'non_life premium': {
    header:
      '年,月,總計_百萬元,年增率,火災保險_百萬元,海上保險_百萬元,汽車保險_百萬元,航空險_百萬元,其他財產保險合計_百萬元,其他財產保險工程險_百萬元,其他財產保險責任險_百萬元,其他財產保險信用保證保險_百萬元,其他財產保險傷害險_百萬元,其他財產保險健康險_百萬元,其他財產保險其他_百萬元,公告日期',
    lines: NON_LIFE,
  },
  'non_life claims': {
    header:
      '年,月,總計,年月增率,火災保險_百萬元,海上保險_百萬元,汽車保險_百萬元,航空險_百萬元,其他財產保險合計_百萬元,工程險_百萬元,責任險_百萬元,信用保證保險_百萬元,傷害險_百萬元,健康險_百萬元,其他_百萬元,公告日期',
    lines: NON_LIFE,
  },
};

// 2026-12-26 用真實檔案核對過：2008-01 起每月一列，前面和中間夾年度合計（月份空白）、頁碼、文末附註，都不收。
// 險種空白是當時還沒有分開統計（團體年金 2016-06 起、產險健康險），不存列。各險種加起來跟總計只有 2017-01～03 的壽險保費差超過 3（最多 56 百萬元），所以容許差 100。
export const parseInsuranceMarket = (
  csv: string,
  insuranceType: MonthlyInsuranceMarketPoint['insuranceType'],
  measure: MonthlyInsuranceMarketPoint['measure']
): MonthlyInsuranceMarketPoint[] => {
  const { header, lines } = FILES[`${insuranceType} ${measure}`];
  const [head, ...rows] = parseCsv(csv);
  const name = `保發中心 ${insuranceType} ${measure}`;
  if (head?.join(',') !== header) throw new Error(`${name} 的表頭欄位跟預期不符，格式可能已變更。`);
  return rows.flatMap((row) => {
    const [year = '', month = '', total] = row;
    if (/^(\d{1,2}|註：.*|資料來源)$/.test(year) || (/^\d{4}$/.test(year) && month === '')) return [];
    const label = `${name} ${year}-${month}`;
    if (!/^20\d{2}$/.test(year) || !/^(0[1-9]|1[0-2])$/.test(month) || row.length < head.length) throw new Error(`${label}：有一列看不懂，來源格式可能已變更。`);
    const amounts = lines.map((line, i) => ({ line, amount: parseSourceNumber(row[i + 4], [''], `${label} ${line}`) }));
    const sum = amounts.filter((a) => a.line !== PROPERTY_SUBTOTAL).reduce((s, a) => s + (a.amount ?? 0), 0);
    const expected = parseSourceNumber(total, [], `${label} 總計`)!;
    if (Math.abs(expected - sum) > 100) throw new Error(`${label}：各險種加起來是 ${sum}，總計是 ${expected}，欄位可能錯位。`);
    return amounts.flatMap(({ line, amount }) =>
      amount === null || line === PROPERTY_SUBTOTAL
        ? []
        : [{ year: Number(year), month: Number(month), insuranceType, measure, insuranceLine: line, amountMillionNtd: amount }]
    );
  });
};

export interface AnnualInsuranceMarketIndicatorPoint {
  year: number; // 西元年
  premiumPerCapitaNtd: number;
  nonLifePremiumPerCapitaNtd: number;
  lifePremiumPerCapitaNtd: number;
  premiumToGdpPercent: number;
  nonLifePremiumToGdpPercent: number;
  lifePremiumToGdpPercent: number;
  policiesPerPopulationPercent: number | null;
  insuredAmountToIncomePercent: number | null;
  averageDividendRatePercent: number | null;
  persistency13mCountPercent: number | null;
  persistency13mAmountPercent: number | null;
  persistency25mCountPercent: number | null;
  persistency25mAmountPercent: number | null;
}

const DENSITY_HEADER =
  '年,保險密度總計_元,保險密度財產保險_元,保險密度人身保險_元,保險滲透度總計%,保險滲透度財產保險%,保險滲透度人身保險%,人壽保險及年金保險投保率%,人壽保險及年金保險普及率%,人壽保險及年金保險壽險平均分紅利率%,備註';
const PERSISTENCY_HEADER = '年,保單繼續率第13個月件數,保單繼續率第13個月保額,保單繼續率第25個月件數,保單繼續率第25個月保額,備註';

const yearRows = (csv: string, header: string, name: string) => {
  const [head, ...rows] = parseCsv(csv);
  if (head?.join(',') !== header) throw new Error(`保發中心${name}的表頭欄位跟預期不符，格式可能已變更。`);
  return rows.map((row) => {
    if (!/^20\d{2}$/.test(row[0] ?? '')) throw new Error(`保發中心${name}有一列看不懂：「${row[0]}」。`);
    return { year: Number(row[0]), n: (i: number) => parseSourceNumber(row[i], [], `保發中心${name} ${row[0]} 第 ${i + 1} 欄`)!, optional: (i: number) => parseSourceNumber(row[i], [''], `保發中心${name} ${row[0]} 第 ${i + 1} 欄`) };
  });
};

export const parseInsuranceMarketIndicator = (densityCsv: string, persistencyCsv: string): AnnualInsuranceMarketIndicatorPoint[] => {
  const persistency = new Map(yearRows(persistencyCsv, PERSISTENCY_HEADER, '保單繼續率').map((r) => [r.year, [r.n(1), r.n(2), r.n(3), r.n(4)] as const]));
  return yearRows(densityCsv, DENSITY_HEADER, '保險密度').map(({ year, n, optional }) => {
    const [count13, amount13, count25, amount25] = persistency.get(year) ?? [null, null, null, null];
    return {
      year,
      premiumPerCapitaNtd: n(1),
      nonLifePremiumPerCapitaNtd: n(2),
      lifePremiumPerCapitaNtd: n(3),
      premiumToGdpPercent: n(4),
      nonLifePremiumToGdpPercent: n(5),
      lifePremiumToGdpPercent: n(6),
      policiesPerPopulationPercent: optional(7),
      insuredAmountToIncomePercent: optional(8),
      averageDividendRatePercent: optional(9),
      persistency13mCountPercent: count13,
      persistency13mAmountPercent: amount13,
      persistency25mCountPercent: count25,
      persistency25mAmountPercent: amount25,
    };
  });
};
