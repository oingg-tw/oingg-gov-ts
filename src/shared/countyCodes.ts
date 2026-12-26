// 縣市的英文字母代碼（身分證、聯徵中心、財政部電子發票都用這一套），來源只有名稱時補上，讓各張縣市表接得起來。
const COUNTY_CODES: Record<string, string> = {
  臺北市: 'A',
  臺中市: 'B',
  基隆市: 'C',
  臺南市: 'D',
  高雄市: 'E',
  新北市: 'F',
  宜蘭縣: 'G',
  桃園市: 'H',
  嘉義市: 'I',
  新竹縣: 'J',
  苗栗縣: 'K',
  南投縣: 'M',
  彰化縣: 'N',
  新竹市: 'O',
  雲林縣: 'P',
  嘉義縣: 'Q',
  屏東縣: 'T',
  花蓮縣: 'U',
  臺東縣: 'V',
  金門縣: 'W',
  澎湖縣: 'X',
  連江縣: 'Z',
};

/** 不是 22 縣市（例如「國家公園」）回 null，由呼叫端決定能不能接受。 */
export const countyCodeOf = (countyName: string): string | null => COUNTY_CODES[countyName.replace('台', '臺')] ?? null;

const COUNTY_NAMES = Object.fromEntries(Object.entries(COUNTY_CODES).map(([name, code]) => [code, name]));

/** 字母代碼的縣市名稱；不是 22 縣市的代碼回 null。 */
export const countyNameOf = (countyCode: string): string | null => COUNTY_NAMES[countyCode] ?? null;
