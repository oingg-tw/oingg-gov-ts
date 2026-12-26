import { countyCodeOf } from '@/shared/countyCodes';
import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

// 年齡層：十歲一層（跟聯徵中心的借款人年齡分段對得起來），另加算扶養比用的 0～14、65 以上，兩組會重疊
const AGE_BANDS = {
  populationAge0To9: [0, 9],
  populationAge10To19: [10, 19],
  populationAge20To29: [20, 29],
  populationAge30To39: [30, 39],
  populationAge40To49: [40, 49],
  populationAge50To59: [50, 59],
  populationAge60To69: [60, 69],
  populationAge70To79: [70, 79],
  populationAge80Over: [80, 100],
  populationAge0To14: [0, 14],
  populationAge65Over: [65, 100],
} as const;
const COUNTS = ['householdCount', 'populationTotal', 'populationMale', 'populationFemale', 'birthCount', 'deathCount', 'oppositeSexMarriageCount', 'oppositeSexDivorceCount'] as const;
type Measure = (typeof COUNTS)[number] | keyof typeof AGE_BANDS;

export type MonthlyTownshipPopulationPoint = {
  year: number; // 西元年
  month: number; // 1-12
  townshipCode: string; // 戶政司行政區代碼前 8 碼
  countyCode: string;
  countyName: string;
  townshipName: string;
  sameSexMarriageCount: number | null; // 2020-08 以前來源沒有給
  sameSexDivorceCount: number | null;
} & Record<Measure, number>;

const AGES = Array.from({ length: 101 }, (_, age) => (age === 100 ? 'people_age_100up' : `people_age_${String(age).padStart(3, '0')}`));

type Row = Record<string, string>;

// 平臺 CSV 的中文欄名 → API 的欄名。單一年齡是「0歲-男」…「100歲以上-女」，另外換。
const CSV_FIELDS: Record<string, string> = {
  統計年月: 'statistic_yyymm',
  區域別代碼: 'district_code',
  區域別: 'site_id',
  村里: 'village',
  村里名稱: 'village',
  戶數: 'household_no',
  人口數: 'people_total',
  '人口數-男': 'people_total_m',
  '人口數-女': 'people_total_f',
  出生數: 'birth_total',
  死亡數: 'death_total',
  結婚對數_異性: 'marry_pair_OppositeSex',
  結婚對數_同性: 'marry_pair_SameSex',
  離婚對數_異性: 'divorce_pair_OppositeSex',
  離婚對數_同性: 'divorce_pair_SameSex',
};

/** API 缺的或掉列的月份改用平臺上的 CSV，換成跟 API 一樣的欄名。用不到的欄不收，少了要用的欄會在讀那一欄時丟錯。 */
export const parseRisCsv = (csv: string): Row[] => {
  const [head = [], ...rows] = parseCsv(csv);
  const fields = head.map((name) => {
    const [, age, sex] = /^(\d+)歲(?:以上)?-([男女])$/.exec(name) ?? [];
    return age ? `${AGES[Number(age)]}_${sex === '男' ? 'm' : 'f'}` : CSV_FIELDS[name];
  });
  return rows.map((row) => {
    if (row.length !== head.length) throw new Error(`戶政司平臺檔案有一列是 ${row.length} 欄（預期 ${head.length}）：「${row.slice(0, 4).join(',')}」`);
    return Object.fromEntries(fields.flatMap((field, i) => (field ? [[field, row[i]!]] : [])));
  });
};

// 人口有、出生死亡那份沒有的里，2026-12-26 逐月核對過只有這一個（花蓮市民治里，62 人）
const POPULATION_ONLY_VILLAGES = ['10704 10015010011'];

/** 把一個月的村里資料加總到鄉鎮市區。ODRP014 是戶數和單一年齡人口，ODRP010、ODRP060 是出生、死亡、結婚、離婚，兩份的村里要一樣。 */
export class TownshipAggregator {
  private readonly townships = new Map<string, MonthlyTownshipPopulationPoint>();
  private readonly villages = { population: new Set<string>(), vitals: new Set<string>() };
  private readonly villagesWithEvents = new Set<string>();

  constructor(
    private readonly year: number,
    private readonly month: number
  ) {}

  addPopulation = (rows: Row[]): void => {
    for (const row of rows) {
      const { township, n } = this.read(row, this.villages.population);
      const [total, male, female] = [n('people_total'), n('people_total_m'), n('people_total_f')];
      const men = AGES.map((age) => n(`${age}_m`));
      const women = AGES.map((age) => n(`${age}_f`));
      const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
      if (male + female !== total || sum(men) !== male || sum(women) !== female) {
        throw new Error(`戶政司人口 ${this.year}-${this.month} ${row.site_id}${row.village}：各年齡加總不等於總人數，欄位可能錯位。`);
      }
      township.householdCount += n('household_no');
      township.populationTotal += total;
      township.populationMale += male;
      township.populationFemale += female;
      for (const [band, [from, to]] of Object.entries(AGE_BANDS)) {
        township[band as keyof typeof AGE_BANDS] += sum(men.slice(from, to + 1)) + sum(women.slice(from, to + 1));
      }
    }
  };

  addVitals = (rows: Row[]): void => {
    for (const row of rows) {
      const { township, n } = this.read(row, this.villages.vitals);
      if (['birth_total', 'death_total', row.marry_pair_SameSex === undefined ? 'marry_pair' : 'marry_pair_OppositeSex'].some((field) => n(field) > 0)) {
        this.villagesWithEvents.add(row.district_code!);
      }
      township.birthCount += n('birth_total');
      township.deathCount += n('death_total');
      // ODRP010 只有異性的對數；ODRP060（含同婚）異性、同性分開給
      if (row.marry_pair_SameSex === undefined) {
        township.oppositeSexMarriageCount += n('marry_pair');
        township.oppositeSexDivorceCount += n('divorce_pair');
        continue;
      }
      township.oppositeSexMarriageCount += n('marry_pair_OppositeSex');
      township.oppositeSexDivorceCount += n('divorce_pair_OppositeSex');
      township.sameSexMarriageCount = (township.sameSexMarriageCount ?? 0) + n('marry_pair_SameSex');
      township.sameSexDivorceCount = (township.sameSexDivorceCount ?? 0) + n('divorce_pair_SameSex');
    }
  };

  result = (): MonthlyTownshipPopulationPoint[] => {
    const { population, vitals } = this.villages;
    // 剛裁併的里會留在出生死亡那份、數字全 0，不影響加總；其他對不起來的就是檔案不完整
    const missing =
      [...population].find((code) => !vitals.has(code) && !POPULATION_ONLY_VILLAGES.includes(`${this.period} ${code}`)) ??
      [...this.villagesWithEvents].find((code) => !population.has(code));
    if (missing || population.size === 0) throw new Error(`戶政司 ${this.period}：人口和出生死亡兩份的村里不一樣（例如 ${missing ?? '沒有資料'}），檔案可能不完整。`);
    return [...this.townships.values()];
  };

  private get period(): string {
    return `${this.year - 1911}${String(this.month).padStart(2, '0')}`;
  }

  private read(row: Row, seen: Set<string>) {
    const { period } = this;
    const code = row.district_code ?? '';
    // 高雄三民、鳳山早年各有兩個戶政事務所，寫成「三民一」（64000051）、「三民二」（64000052），併回現在的三民區（64000050）
    const split = /^高雄市(三民|鳳山)[一二]$/.exec(row.site_id ?? '');
    const [, countyName, townshipName] = /^(.{2}[縣市])(.+)$/.exec(split ? `高雄市${split[1]}區` : (row.site_id ?? '')) ?? [];
    const countyCode = countyCodeOf(countyName ?? '');
    if (!/^\d{11}$/.test(code) || !countyCode || !countyName || !townshipName || row.statistic_yyymm !== period || seen.has(code)) {
      throw new Error(`戶政司 ${period}：有一列的年月、行政區代碼或名稱看不懂，或村里重複（${row.statistic_yyymm} ${code} ${row.site_id}${row.village}）。`);
    }
    seen.add(code);
    const townshipCode = split ? `${code.slice(0, 7)}0` : code.slice(0, 8);
    let township = this.townships.get(townshipCode);
    if (!township) {
      const zeros = Object.fromEntries([...COUNTS, ...Object.keys(AGE_BANDS)].map((key) => [key, 0])) as Record<Measure, number>;
      township = { year: this.year, month: this.month, townshipCode, countyCode, countyName, townshipName, sameSexMarriageCount: null, sameSexDivorceCount: null, ...zeros };
      this.townships.set(townshipCode, township);
    }
    return { township, n: (field: string) => parseSourceNumber(row[field], [], `戶政司 ${period} ${row.site_id}${row.village} ${field}`)! };
  }
}
