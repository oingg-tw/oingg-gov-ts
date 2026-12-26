import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

export type TaxIndustryLevel = 'total' | 'section' | 'division' | 'group'; // 總計、大類（A～X）、中類（2 碼）、小類（3 碼）

export interface MonthlyBusinessSalesPoint {
  year: number; // 西元年
  month: number; // 1-12，來源的申報月份
  classificationVersion: number; // 稅務行業標準分類第幾次修訂
  taxIndustryLevel: TaxIndustryLevel;
  taxIndustryCode: string;
  taxIndustryName: string;
  businessCount: number;
  salesAmountThousandNtd: number | null; // null 是來源不公開（isSuppressed）
  isSuppressed: boolean;
}

const LEVELS: Record<number, TaxIndustryLevel> = { 1: 'section', 2: 'division', 3: 'group' };

const parseIndustry = (label: string): Pick<MonthlyBusinessSalesPoint, 'taxIndustryLevel' | 'taxIndustryCode' | 'taxIndustryName'> => {
  if (label === '總計') return { taxIndustryLevel: 'total', taxIndustryCode: 'total', taxIndustryName: label };
  // 大類「C.製造業」、中類「26電子零組件製造業」（批發、零售是「45-46」「47-48」）、小類「261半導體製造業」
  const [, section, division, group, name = ''] = /^(?:([A-Z])\.|(\d{2}(?:-\d{2})?)(?!\d)|(\d{3})(?!\d))(.+)$/.exec(label) ?? [];
  const code = section ?? group ?? division;
  if (!code) throw new Error(`營利事業銷售額有看不懂的行業：「${label}」，來源格式可能已變更。`);
  return { taxIndustryLevel: LEVELS[section ? 1 : group ? 3 : 2]!, taxIndustryCode: code, taxIndustryName: name };
};

// 2026-12-26 用三個分類版本的真實檔案核對過：一列是「112年 1月/ 261半導體製造業」，後面是全國的家數、銷售額（千元）。
// 「(D)」是家數太少不公開，「－」是沒有（家數和銷售額都存 0）。銷售額可能是負的（退貨折讓）。全年和累計的列不收。
export const parseBusinessSales = (csv: string, classificationVersion: number): MonthlyBusinessSalesPoint[] => {
  const [head, ...rows] = parseCsv(csv);
  if (head?.join(',') !== '項目及地區別,總計/家數,總計/銷售額') throw new Error('營利事業銷售額的表頭欄位跟預期不符，格式可能已變更。');
  const byMonth = new Map<string, MonthlyBusinessSalesPoint[]>();
  for (const [label = '', count, sales] of rows) {
    const [, period = '', industry = ''] = /^(.+?)\/ (.+)$/.exec(label) ?? [];
    if (/^\d{3}年( \(\d+~\d+月\))?$/.test(period)) continue;
    const [, rocYear, month] = /^(\d{3})年 (\d{1,2})月$/.exec(period) ?? [];
    if (!rocYear || Number(month) < 1 || Number(month) > 12) throw new Error(`營利事業銷售額有一列看不懂：「${label}」，來源格式可能已變更。`);
    const isSuppressed = sales === '(D)';
    const point: MonthlyBusinessSalesPoint = {
      year: Number(rocYear) + 1911,
      month: Number(month),
      classificationVersion,
      ...parseIndustry(industry),
      businessCount: parseSourceNumber(count, ['－'], `營利事業家數 ${label}`) ?? 0,
      salesAmountThousandNtd: isSuppressed ? null : (parseSourceNumber(sales, ['－'], `營利事業銷售額 ${label}`) ?? 0),
      isSuppressed,
    };
    byMonth.set(period, [...(byMonth.get(period) ?? []), point]);
  }
  for (const [period, points] of byMonth) {
    const total = points.filter((p) => p.taxIndustryLevel === 'total');
    const sections = points.filter((p) => p.taxIndustryLevel === 'section');
    const difference = sections.reduce((sum, p) => sum + (p.salesAmountThousandNtd ?? 0), 0) - (total[0]?.salesAmountThousandNtd ?? NaN);
    // 四捨五入：20 個大類最多差 10 出頭；大類有不公開的就沒辦法比
    if (total.length !== 1 || (!sections.some((p) => p.isSuppressed) && !(Math.abs(difference) <= (sections.length + 1) / 2))) {
      throw new Error(`營利事業銷售額 ${period}：各大類加總不等於總計，欄位可能錯位。`);
    }
  }
  return [...byMonth.values()].flat();
};
