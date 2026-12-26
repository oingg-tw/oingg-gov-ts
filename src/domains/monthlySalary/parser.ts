import { parseSourceNumber } from '@/shared/parseSourceValue';

// 主計總處的 XML：一個月一筆，欄名是中英文連在一起（<製造業_Manufacturing_金額_新臺幣元>）。月份寫「202610Ⓟ」，Ⓟ 初步、Ⓡ 修正後；
// 只有年份的（「2026Ⓟ」）是年平均，不收。
export type SalaryGroupType = 'total' | 'sex' | 'broad_industry' | 'standard_industry';
export interface MonthlySalaryPoint {
  year: number;
  month: number; // 1-12
  groupType: SalaryGroupType;
  groupName: string;
  averageRegularSalaryNtd: number | null;
  averageTotalSalaryNtd: number | null;
  releaseStatus: 'preliminary' | 'revised' | null;
}

const OTHER_GROUPS: Record<string, SalaryGroupType> = { 工業及服務業: 'total', 男性: 'sex', 女性: 'sex', 工業: 'broad_industry', 服務業: 'broad_industry' };
const STATUS = { 'Ⓟ': 'preliminary', 'Ⓡ': 'revised', '': null } as const;
const GROUPS = 22;

const parseFile = (xml: string, root: string) => {
  const months = new Map<string, { year: number; month: number; status: keyof typeof STATUS; values: Map<string, number | null> }>();
  for (const [, record] of xml.matchAll(new RegExp(`<${root}>([\\s\\S]*?)</${root}>`, 'g'))) {
    const period = /<年月別_Year_and_month>([^<]*)</.exec(record!)?.[1]?.trim() ?? '';
    if (/^\d{4}[ⓅⓇ]?$/.test(period)) continue;
    const match = /^(\d{4})(0[1-9]|1[0-2])([ⓅⓇ]?)$/.exec(period);
    if (!match) throw new Error(`${root}：看不懂的月份「${period}」，來源格式可能已變更。`);
    const values = new Map<string, number | null>();
    for (const [, name, value] of record!.matchAll(/<([^<>/]+?)__?[A-Z][A-Za-z_]*_金額_新臺幣元>([^<]*)</g)) {
      values.set(name!.replaceAll('_', '、'), parseSourceNumber(value, ['-'], `${root} ${period} ${name}`)); // XML 的標籤不能有頓號，來源換成底線
    }
    if (values.size !== GROUPS) throw new Error(`${root} ${period}：有 ${values.size} 個分類（預期 ${GROUPS}），來源格式可能已變更。`);
    months.set(`${match[1]}${match[2]}`, { year: Number(match[1]), month: Number(match[2]), status: match[3] as keyof typeof STATUS, values });
  }
  return months;
};

export const parseMonthlySalary = (totalXml: string, regularXml: string): MonthlySalaryPoint[] => {
  const totals = parseFile(totalXml, '每人每月總薪資');
  const regulars = parseFile(regularXml, '每人每月經常性薪資');
  if (totals.size !== regulars.size) throw new Error(`總薪資有 ${totals.size} 個月、經常性薪資有 ${regulars.size} 個月，兩個檔對不起來。`);
  return [...totals].flatMap(([period, { year, month, status, values }]) => {
    const regular = regulars.get(period);
    if (!regular || regular.status !== status) throw new Error(`${period}：總薪資和經常性薪資的月份或修正狀態對不起來。`);
    return [...values].map(([groupName, averageTotalSalaryNtd]) => {
      const averageRegularSalaryNtd = regular.values.get(groupName);
      if (averageRegularSalaryNtd === undefined) throw new Error(`${period} ${groupName}：只有總薪資，沒有經常性薪資的欄位。`);
      return { year, month, groupType: OTHER_GROUPS[groupName] ?? 'standard_industry', groupName, averageRegularSalaryNtd, averageTotalSalaryNtd, releaseStatus: STATUS[status] };
    });
  });
};
