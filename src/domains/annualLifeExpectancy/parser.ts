import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

export interface AnnualLifeExpectancyPoint {
  year: number; // 西元年
  age: number; // 0-85，85 是 85 歲以上
  lifeExpectancyYears: number | null; // 不分性別，早年沒有
  maleLifeExpectancyYears: number;
  femaleLifeExpectancyYears: number;
}

// 2026-12-26 用民國 59～114 年的完整檔核對過：一年 91 列，0、1、2、3、6 月和 0～85 歲。未滿一歲的月齡不收，0 歲那列就是出生時。
export const parseAnnualLifeExpectancy = (csv: string): AnnualLifeExpectancyPoint[] => {
  const [head, ...rows] = parseCsv(csv);
  if (head?.join(',') !== '平均餘命,總計,男,女') throw new Error('內政部平均餘命的表頭欄位跟預期不符，格式可能已變更。');
  return rows.flatMap(([label = '', total, male, female]) => {
    const [, rocYear, value, unit] = /^(\d{2,3})年\/ (\d+)(月|歲|歲以上)$/.exec(label) ?? [];
    if (!rocYear) throw new Error(`內政部平均餘命有一列看不懂：「${label}」，來源格式可能已變更。`);
    if (unit === '月') return [];
    return [
      {
        year: Number(rocYear) + 1911,
        age: Number(value),
        lifeExpectancyYears: parseSourceNumber(total, ['-'], `內政部平均餘命 ${label} 總計`),
        maleLifeExpectancyYears: parseSourceNumber(male, [], `內政部平均餘命 ${label} 男`)!,
        femaleLifeExpectancyYears: parseSourceNumber(female, [], `內政部平均餘命 ${label} 女`)!,
      },
    ];
  });
};
