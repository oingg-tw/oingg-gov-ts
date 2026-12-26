import { INDUSTRY_NAMES } from '@/domains/annualOccupationSalary/industryNames';
import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

export interface AnnualOccupationSalaryPoint {
  year: number;
  standardIndustryCode: string;
  standardIndustryName: string;
  occupationName: string;
  employeeCount: number | null;
  averageRegularSalaryNtd: number | null;
  averageMonthlyTotalSalaryNtd: number | null;
  priorYearAverageAnnualSalaryNtd: number | null;
}

const MISSING = ['-', '---']; // 來源沒有說明兩種有什麼不同
const tenThousandToNtd = (value: number | null): number | null => (value === null ? null : Math.round(value * 10_000));

/**
 * 勞動部開放資料的 CSV，一個行業大類一個檔，只有最新一年。最後一欄的欄名帶民國年（113年1月至113年12月……）。
 * 來源把每個職業都列出來，三個數字都沒有的（那個行業沒有這個職業，或樣本太少不公布）不收，歷史檔也沒有這種列。
 */
export const parseAnnualOccupationSalary = (csv: string): AnnualOccupationSalaryPoint[] => {
  const [header, ...rows] = parseCsv(csv);
  if (!/^序號,年度,職類別,行業別,7月底受僱員工人數,7月經常性薪資（金額元）,(\d{3})年1月至\1年12月全年薪資所得（金額萬元）$/.test(header?.join(',') ?? '')) {
    throw new Error(`職類別薪資：欄位名稱對不上（${header?.join(',')}），來源格式可能已變更。`);
  }
  return rows.flatMap((row) => {
    const [, year, occupationName, code, employees, regular, annual] = row;
    const label = `職類別薪資 ${year} ${code} ${occupationName}`;
    const standardIndustryName = INDUSTRY_NAMES[code ?? ''];
    if (row.length !== 7 || !/^20\d{2}$/.test(year ?? '') || !occupationName || !standardIndustryName) throw new Error(`${label}：年度、職類或行業代碼看不懂，來源格式可能已變更。`);
    const [employeeCount, averageRegularSalaryNtd, annualTenThousand] = [employees, regular, annual].map((figure) => parseSourceNumber(figure, MISSING, label)) as [number | null, number | null, number | null];
    if (employeeCount === null && averageRegularSalaryNtd === null && annualTenThousand === null) return [];
    return {
      year: Number(year),
      standardIndustryCode: code!,
      standardIndustryName,
      occupationName: occupationName.trim(),
      employeeCount,
      averageRegularSalaryNtd,
      averageMonthlyTotalSalaryNtd: null,
      priorYearAverageAnnualSalaryNtd: tenThousandToNtd(annualTenThousand),
    };
  });
};

// 歷史檔只有行業名稱。大類改過名字，照意思接到現在的字母；2003～2007 年的分類有五個跟現在對不上，用舊分類（第 7 次修訂）的字母。
const SECTIONS: Record<string, string> = {
  工業及服務業: 'total',
  礦業及土石採取業: 'B',
  製造業: 'C',
  電力及燃氣供應業: 'D',
  用水供應及污染整治業: 'E',
  營造業: 'F',
  營建工程業: 'F',
  批發及零售業: 'G',
  運輸及倉儲業: 'H',
  住宿及餐飲業: 'I',
  資訊及通訊傳播業: 'J',
  '出版、影音製作、傳播及資通訊服務業': 'J',
  出版影音及資通訊業: 'J',
  '金融、保險業': 'K',
  金融及保險業: 'K',
  不動產業: 'L',
  '專業、科學及技術服務業': 'M',
  支援服務業: 'N',
  教育服務業: 'P',
  教育業: 'P',
  醫療保健及社會工作服務業: 'Q',
  醫療保健服務業: 'Q',
  '藝術、娛樂及休閒服務業': 'R',
  其他服務業: 'S',
};
const OLD_SECTIONS: Record<string, string> = { 水電燃氣業: 'D', '運輸、倉儲及通信業': 'H', 不動產及租賃業: 'J', 醫療保健服務業: 'M', '文化、運動及休閒服務業': 'N' };
const sectionCode = (year: number, name: string): string => {
  const old = year < 2008 ? OLD_SECTIONS[name] : undefined;
  if (old) return `R7-${old}`;
  const section = SECTIONS[name];
  if (!section) throw new Error(`職類別薪資歷史 ${year}：沒看過的行業「${name}」。`);
  return section === 'total' ? section : `${section}000000000`;
};

/** data/history/occupation-salaries.csv.gz */
export const parseOccupationSalaryHistory = (csv: string): AnnualOccupationSalaryPoint[] =>
  parseCsv(csv)
    .slice(1)
    .map(([yearText, industryName, occupationName, employees, regular, total, annual]) => {
      const year = Number(yearText);
      const label = `職類別薪資歷史 ${yearText} ${industryName} ${occupationName}`;
      return {
        year,
        standardIndustryCode: sectionCode(year, industryName!),
        standardIndustryName: industryName!,
        occupationName: occupationName!,
        employeeCount: parseSourceNumber(employees, MISSING, label),
        averageRegularSalaryNtd: parseSourceNumber(regular, MISSING, label),
        averageMonthlyTotalSalaryNtd: parseSourceNumber(total, MISSING, label),
        priorYearAverageAnnualSalaryNtd: tenThousandToNtd(parseSourceNumber(annual, MISSING, label)),
      };
    });
