import { countyCodeOf } from '@/shared/countyCodes';
import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber, parseYmdDate } from '@/shared/parseSourceValue';

export interface HospitalSelfPayDevicePricePoint {
  hospitalCode: string; // 醫事機構代碼
  itemCode: string; // 特材代碼
  hospitalName: string;
  hospitalLevel: string;
  countyCode: string;
  countyName: string;
  deviceCategory: string;
  deviceFunction: string;
  itemName: string;
  permitNumber: string;
  nhiPoints: number;
  hospitalChargeNtd: number;
}

const HOSPITAL_LEVELS: Record<string, string> = { 1: 'medical_center', 2: 'regional_hospital', 3: 'district_hospital', 4: 'clinic' };
// 健保署用行政院主計總處的縣市代碼
const COUNTY_NAMES: Record<string, string> = {
  '63000': '臺北市',
  '64000': '高雄市',
  '65000': '新北市',
  '66000': '臺中市',
  '67000': '臺南市',
  '68000': '桃園市',
  '10002': '宜蘭縣',
  '10004': '新竹縣',
  '10005': '苗栗縣',
  '10007': '彰化縣',
  '10008': '南投縣',
  '10009': '雲林縣',
  '10010': '嘉義縣',
  '10013': '屏東縣',
  '10014': '臺東縣',
  '10015': '花蓮縣',
  '10016': '澎湖縣',
  '10017': '基隆市',
  '10018': '新竹市',
  '10020': '嘉義市',
  '10021': '臺南市', // 改制前的臺南市，來源還有院所用舊碼
  '09007': '連江縣',
  '09020': '金門縣',
};
const PRICE_HEADER = '就醫院所縣市別,特約類別,醫事機構代碼,醫事機構名稱,醫事機構簡稱,自付差額品項類別,自付差額品項功能分類,中文名稱,英文名稱,品項代碼,許可證字號,健保給付點數,特約院所收費,分區業務組,說明';

// 2026-12-26 用真實檔案核對過：現況表，一家院所一個品項一列，沒有缺值。英文名稱、簡稱、分區和說明不收。
export const parseHospitalSelfPayDevicePrice = (csv: string): HospitalSelfPayDevicePricePoint[] => {
  const [head, ...rows] = parseCsv(csv);
  if (head?.join(',') !== PRICE_HEADER) throw new Error('健保署自付差額品項收費的表頭欄位跟預期不符，格式可能已變更。');
  return rows.map((row) => {
    const [county = '', level = '', hospitalCode = '', hospitalName = '', , deviceCategory = '', deviceFunction = '', itemName = '', , itemCode = '', permitNumber = ''] = row.map((v) => v.trim());
    const label = `健保署自付差額品項收費 ${hospitalCode} ${itemCode}`;
    const countyName = COUNTY_NAMES[county];
    const hospitalLevel = HOSPITAL_LEVELS[level];
    if (row.length !== head.length || !countyName || !hospitalLevel || !hospitalCode || !itemCode || !hospitalName || !itemName) {
      throw new Error(`${label}：欄數、縣市（${county}）、特約類別（${level}）或名稱跟預期不符，來源格式可能已變更。`);
    }
    return {
      hospitalCode,
      itemCode,
      hospitalName,
      hospitalLevel,
      countyCode: countyCodeOf(countyName)!,
      countyName,
      deviceCategory,
      deviceFunction,
      itemName,
      permitNumber,
      nhiPoints: parseSourceNumber(row[11], [], `${label} 健保給付點數`)!,
      hospitalChargeNtd: parseSourceNumber(row[12], [], `${label} 特約院所收費`)!,
    };
  });
};

export interface NhiMedicalServiceFeePoint {
  serviceCode: string;
  effectiveFrom: Date;
  effectiveTo: Date | null; // null 是沒有訂結束日
  serviceName: string;
  serviceNameEn: string | null;
  points: number;
  notes: string | null;
}

const FEE_HEADER = '診療項目代碼,健保支付點數,生效起日,生效迄日,英文項目名稱,中文項目名稱,備註';
const NO_END = '29101231';

// 2026-12-26 用真實檔案核對過：6,328 列、6,191 個項目，已經公告的下一版也在裡面（同一個項目兩段期間）。
export const parseNhiMedicalServiceFee = (csv: string): NhiMedicalServiceFeePoint[] => {
  const [head, ...rows] = parseCsv(csv);
  if (head?.join(',') !== FEE_HEADER) throw new Error('健保署支付標準的表頭欄位跟預期不符，格式可能已變更。');
  return rows.map((row) => {
    const [serviceCode = '', points, from, to, nameEn = '', serviceName = '', notes = ''] = row.map((v) => v.trim());
    const label = `健保署支付標準 ${serviceCode}`;
    const effectiveFrom = parseYmdDate(from, `${label} 生效起日`);
    const effectiveTo = to === NO_END ? null : parseYmdDate(to, `${label} 生效迄日`);
    if (row.length !== head.length || !serviceCode || !serviceName || !effectiveFrom || (to !== NO_END && !effectiveTo)) throw new Error(`${label}：欄數、代碼、名稱或生效日跟預期不符，來源格式可能已變更。`);
    return { serviceCode, effectiveFrom, effectiveTo, serviceName, serviceNameEn: nameEn || null, points: parseSourceNumber(points, [], `${label} 點數`)!, notes: notes || null };
  });
};
