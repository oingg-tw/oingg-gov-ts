import { MOI_NATIONAL_TOTAL } from '@/adapters/moi/statistics';
import { countyCodeOf } from '@/shared/countyCodes';
import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

export const NATIONAL = '全國';

export interface SemiannualUrbanLandPriceIndexPoint {
  year: number; // 西元年
  half: number; // 1 上半年、2 下半年
  regionName: string; // 全國或縣市
  countyCode: string | null; // 全國是 null
  indexValue: number;
  residentialIndexValue: number | null; // 三種分區從 2023 下半年起
  commercialIndexValue: number | null;
  industrialIndexValue: number | null;
}

// 2026-12-26 用民國 98～114 年的完整檔核對過：2018 上半年以前全是 "-"（重新定基後沒有往前算），不存列。112 年上半年 = 100。
export const parseUrbanLandPriceIndex = (csv: string): SemiannualUrbanLandPriceIndexPoint[] => {
  const [head, ...rows] = parseCsv(csv);
  if (head?.join(',') !== '都市地價指數,總指數,住宅區,商業區,工業區') throw new Error('內政部都市地價指數的表頭欄位跟預期不符，格式可能已變更。');
  return rows.flatMap(([label = '', total, residential, commercial, industrial]) => {
    const [, rocYear, half, region = ''] = /^(\d{2,3})(上|下)半年\/ (.+)$/.exec(label) ?? [];
    const regionName = region === MOI_NATIONAL_TOTAL ? NATIONAL : region;
    const countyCode = countyCodeOf(regionName);
    if (!rocYear || (!countyCode && regionName !== NATIONAL)) throw new Error(`內政部都市地價指數有一列看不懂：「${label}」，來源格式可能已變更。`);
    const n = (value: string | undefined, name: string) => parseSourceNumber(value, ['-'], `內政部都市地價指數 ${label} ${name}`);
    const indexValue = n(total, '總指數');
    if (indexValue === null) return [];
    return [
      {
        year: Number(rocYear) + 1911,
        half: half === '上' ? 1 : 2,
        regionName,
        countyCode,
        indexValue,
        residentialIndexValue: n(residential, '住宅區'),
        commercialIndexValue: n(commercial, '商業區'),
        industrialIndexValue: n(industrial, '工業區'),
      },
    ];
  });
};

export type LandValueType = 'announced_land_value' | 'announced_current_land_value';
export interface AnnualLandValueAdjustmentPoint {
  year: number; // 西元年
  valueType: LandValueType;
  regionName: string; // 全國或縣市
  countyCode: string | null;
  changePercent: number;
}

// 欄序是全國加 22 縣市，兩個檔的縣市相同，英文欄名的寫法不完全一致，所以用欄序對
const REGIONS = [NATIONAL, '新北市', '臺北市', '桃園市', '臺中市', '臺南市', '高雄市', '宜蘭縣', '新竹縣', '苗栗縣', '彰化縣', '南投縣', '雲林縣', '嘉義縣', '屏東縣', '臺東縣', '花蓮縣', '澎湖縣', '基隆市', '新竹市', '嘉義市', '金門縣', '連江縣'];
const REGION_HEADER = /^Year,Nationwide\w*,New_Taipei\w*,Taipei\w*,Taoyuan\w*,Taichung\w*,Tainan\w*,Kaohsiung\w*,Yilan\w*,Hsinchu_County\w*,Miaoli\w*,Changhua\w*,Nantou\w*,Yunlin\w*,Chiayi_County\w*,Pingtung\w*,Taitung\w*,Hualien\w*,Penghu\w*,Keelung\w*,Hsinchu_City\w*,Chiayi_City\w*,Kinmen\w*,Lienchiang[\w ]*$/;

export const parseLandValueAdjustment = (csv: string, valueType: LandValueType): AnnualLandValueAdjustmentPoint[] => {
  const [head, ...rows] = parseCsv(csv);
  if (!REGION_HEADER.test(head?.join(',') ?? '')) throw new Error(`內政部 ${valueType} 調幅的表頭欄位跟預期不符，格式可能已變更。`);
  return rows.flatMap(([year = '', ...values]) => {
    if (!/^20\d{2}$/.test(year) || values.length !== REGIONS.length) throw new Error(`內政部 ${valueType} 調幅有一列看不懂：「${year}」（${values.length} 個數字）。`);
    return REGIONS.map((regionName, i) => ({
      year: Number(year),
      valueType,
      regionName,
      countyCode: countyCodeOf(regionName),
      changePercent: parseSourceNumber(values[i], [], `內政部 ${valueType} 調幅 ${year} ${regionName}`)!,
    }));
  });
};
