import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

// 勞動部初任人員薪資的兩個檔：平均（各特性）和分位數（特性比較少）。特性寫成「任職行業_製造業」，全部的寫「全體」；金額是千元。
export type StartingSalaryGroupType = 'total' | 'sex' | 'company_size' | 'standard_industry' | 'field_of_study';
export interface AnnualStartingSalaryPoint {
  year: number;
  educationLevel: string;
  groupType: StartingSalaryGroupType;
  groupName: string;
  sharePct: number | null;
  averageSalaryNtd: number | null;
  p10SalaryNtd: number | null;
  p25SalaryNtd: number | null;
  medianSalaryNtd: number | null;
  p75SalaryNtd: number | null;
  p90SalaryNtd: number | null;
}

const GROUP_TYPES: Record<string, StartingSalaryGroupType> = { 性別: 'sex', 任職公司規模: 'company_size', 任職行業: 'standard_industry', 就讀學科: 'field_of_study' };
const AVERAGE_HEADER = '年度,教育程度別,特性別,占該教育程度別初任人員人數結構比（%）,薪資平均數（千元）';
const PERCENTILE_HEADER = '年度,教育程度別,特性別,薪資D1（千元）,薪資Q1（千元）,薪資中位數（千元）,薪資Q3（千元）,薪資D9（千元）';

const parseFile = (csv: string, expected: string) => {
  const [header, ...rows] = parseCsv(csv);
  if (header?.join(',') !== expected) throw new Error(`初任人員薪資：欄位名稱對不上（${header?.join(',')}），來源格式可能已變更。`);
  return rows.map((row) => {
    const [rocYear, educationLevel, characteristic, ...figures] = row;
    const label = `初任人員薪資 ${rocYear} ${educationLevel} ${characteristic}`;
    const [prefix, ...rest] = (characteristic ?? '').split('_');
    const groupType = characteristic === '全體' ? 'total' : GROUP_TYPES[prefix!];
    if (row.length !== header.length || !/^1\d{2}$/.test(rocYear ?? '') || !educationLevel || !groupType) throw new Error(`${label}：年度、教育程度或特性看不懂，來源格式可能已變更。`);
    return {
      key: { year: Number(rocYear) + 1911, educationLevel, groupType, groupName: groupType === 'total' ? '全體' : rest.join('_') },
      figures: figures.map((figure) => parseSourceNumber(figure, ['-'], label)),
    };
  });
};
const ntd = (thousand: number | null | undefined): number | null => (thousand == null ? null : Math.round(thousand * 1000));

export const parseAnnualStartingSalary = (averageCsv: string, percentileCsv: string): AnnualStartingSalaryPoint[] => {
  const idOf = (key: object) => JSON.stringify(key);
  const averages = new Map(parseFile(averageCsv, AVERAGE_HEADER).map((row) => [idOf(row.key), row]));
  const percentiles = new Map(parseFile(percentileCsv, PERCENTILE_HEADER).map((row) => [idOf(row.key), row]));
  return [...new Map([...averages, ...percentiles])].map(([id, { key }]) => {
    const [sharePct = null, average] = averages.get(id)?.figures ?? [];
    const [p10, p25, median, p75, p90] = percentiles.get(id)?.figures ?? [];
    return { ...key, sharePct, averageSalaryNtd: ntd(average), p10SalaryNtd: ntd(p10), p25SalaryNtd: ntd(p25), medianSalaryNtd: ntd(median), p75SalaryNtd: ntd(p75), p90SalaryNtd: ntd(p90) };
  });
};
