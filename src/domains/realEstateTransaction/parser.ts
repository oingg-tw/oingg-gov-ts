import type { Prisma } from '@prisma/client';
import { countyNameOf } from '@/shared/countyCodes';
import { parseSourceNumber } from '@/shared/parseSourceValue';

export type RealEstateSalePoint = Prisma.RealEstateSaleCreateManyInput;
export type RealEstatePresalePoint = Prisma.RealEstatePresaleCreateManyInput;
export type RealEstateRentalPoint = Prisma.RealEstateRentalCreateManyInput;
export interface RealEstateReleasePoints {
  sales: RealEstateSalePoint[];
  presales: RealEstatePresalePoint[];
  rentals: RealEstateRentalPoint[];
}

const TARGETS: Record<string, string> = {
  土地: 'land',
  建物: 'building',
  '房地(土地+建物)': 'land_building',
  '房地(土地+建物)+車位': 'land_building_parking',
  車位: 'parking',
  租賃房屋: 'rental_house',
  '租賃房屋+車位': 'rental_house_parking',
};
const BUILDING_TYPES: Record<string, string> = {
  透天厝: 'townhouse',
  '公寓(5樓含以下無電梯)': 'apartment',
  '華廈(10層含以下有電梯)': 'mid_rise',
  '住宅大樓(11層含以上有電梯)': 'high_rise',
  '套房(1房1廳1衛)': 'studio',
  '店面(店鋪)': 'storefront',
  辦公商業大樓: 'office_building',
  廠辦: 'factory_office',
  工廠: 'factory',
  倉庫: 'warehouse',
  農舍: 'farmhouse',
  其他: 'other',
};
const PARKING_TYPES: Record<string, string> = {
  坡道平面: 'ramp_flat',
  坡道機械: 'ramp_mechanical',
  升降平面: 'lift_flat',
  升降機械: 'lift_mechanical',
  一樓平面: 'first_floor_flat',
  塔式車位: 'tower',
  其他: 'other',
};
const RENTAL_TYPES: Record<string, string> = {
  '整棟(戶)出租': 'whole_unit',
  分層出租: 'whole_floor',
  獨立套房: 'private_suite',
  分租套房: 'shared_suite',
  分租雅房: 'shared_room',
};
const HOUSING_SERVICES: Record<string, string> = {
  社會住宅代管: 'social_managed',
  社會住宅包租轉租: 'social_sublet',
  一般代管: 'general_managed',
  一般包租: 'general_leased',
  一般轉租: 'general_sublet',
};

// 來源夾帶的控制字元拿掉，\0 還會讓 PostgreSQL 整批寫不進去。打不出來的罕用字來源寫成 ESC 加四碼（815b榔段），留下四碼。
// oxlint-disable-next-line no-control-regex -- 就是要找控制字元
const CONTROL = /[\u0000-\u001f]/g;
const text = (raw: string | undefined): string | null => raw?.replace(CONTROL, '').trim() || null;

/** 台東市、台西鄉寫成「臺」，金峰鄉來源寫成「金fa4b鄉」：改成跟戶政司的鄉鎮市區名稱一致才接得起來。 */
const township = (raw: string | undefined): string | null => text(raw)?.replace('台', '臺').replace('fa4b', '峰') ?? null;

const pick = (names: Record<string, string>, raw: string | undefined, field: string): string | null => {
  const value = text(raw);
  if (value === null) return null;
  const code = names[value];
  if (!code) throw new Error(`實價登錄的${field}出現沒看過的寫法「${value}」。`);
  return code;
};

const yesNo = (raw: string | undefined, field: string): boolean | null => {
  const value = text(raw);
  if (value === null) return null;
  if (value !== '有' && value !== '無') throw new Error(`實價登錄的${field}預期是有或無，收到「${value}」。`);
  return value === '有';
};

/** 民國 7 碼（1150211）或 6 碼（990211）。null 是這一天不存在。 */
const rocDay = (raw: string): Date | null => {
  const m = /^(\d{2,3})(\d{2})(\d{2})$/.exec(raw);
  if (!m) return null;
  const [year, month, day] = [Number(m[1]) + 1911, Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? date : null;
};

const DIGITS = '零一二三四五六七八九';
/** 「15」「015」「十五層」「一百零一層」。null 是看不出層數（見使用執照、地下層）。 */
const floors = (raw: string): number | null => {
  if (/^\d{1,3}$/.test(raw)) return Number(raw) || null;
  const m = /^(?:([一二三四五六七八九])百零?)?(?:([一二三四五六七八九]?)(十))?([一二三四五六七八九])?層$/.exec(raw);
  if (!m) return null;
  const digit = (char: string | undefined) => (char ? DIGITS.indexOf(char) : 0);
  return digit(m[1]) * 100 + (m[3] ? (digit(m[2]) || 1) * 10 : 0) + digit(m[4]) || null;
};

/** 房廳衛數；五位數以上是把別的東西填進來（2123122122 房）。 */
const rooms = (raw: string): number | null => (/^\d{1,4}$/.test(raw) ? Number(raw) : null);

/** 申報人填錯的日期、樓層、房數，來源照樣公布，一批幾百筆以內：存 null 並計數，超過 1% 就是格式換了，丟錯。 */
class Unreadable {
  private readonly fields = new Map<string, { rows: number; bad: number; example: string }>();

  read<T>(raw: string | undefined, field: string, parse: (value: string) => T | null): T | null {
    const value = text(raw);
    if (value === null) return null;
    const seen = this.fields.get(field) ?? { rows: 0, bad: 0, example: '' };
    this.fields.set(field, seen);
    seen.rows++;
    const parsed = parse(value);
    if (parsed === null) {
      seen.bad++;
      seen.example = value;
    }
    return parsed;
  }

  check(releaseCode: string): void {
    const bad = [...this.fields].filter(([, { bad: n }]) => n > 0);
    for (const [field, { rows, bad: n, example }] of bad) {
      if (n > Math.max(20, rows * 0.01)) throw new Error(`實價登錄 ${releaseCode} 的${field}有 ${n}／${rows} 筆看不懂（例如「${example}」），來源格式可能已變更。`);
    }
    if (bad.length > 0) console.log(`[real-estate-transaction] ${releaseCode} 看不懂、存 null 的：${bad.map(([field, { bad: n }]) => `${field} ${n}`).join('、')}`);
  }
}

/** 一個縣市一類一個檔。欄位歷年加過幾次，照表頭找；較早的檔沒有的欄回 undefined。 */
function* sourceRows(csv: string, file: string): Generator<(name: string, optional?: boolean) => string | undefined> {
  // 來源不加引號，出現的引號都是內容裡落單的（B棟"1-9F號）；照 CSV 的規則讀會把後面好幾列黏成一列
  const [header, ...rows] = csv.split('\n').filter((line) => line.trim() !== '').map((line) => line.split(','));
  if (!header) throw new Error(`實價登錄的 ${file} 是空的。`);
  const index = new Map(header.map((name, i) => [name.trim(), i]));
  const unitLabel = index.get('棟及號');
  for (const row of rows) {
    if (row[0]?.startsWith('The villages')) continue; // 第二列是英文表頭，較早的檔沒有
    const extra = row.length - header.length;
    // 「棟及號」裡有逗號時，會多切出幾格
    if (extra > 0 && unitLabel !== undefined) row.splice(unitLabel, extra + 1, row.slice(unitLabel, unitLabel + extra + 1).join(','));
    if (row.length !== header.length) throw new Error(`實價登錄的 ${file} 有一列是 ${row.length} 欄，表頭是 ${header.length} 欄。`);
    yield (name, optional = false) => {
      const at = index.get(name);
      if (at === undefined && !optional) throw new Error(`實價登錄的 ${file} 沒有「${name}」欄，來源格式可能已變更。`);
      return at === undefined ? undefined : row[at];
    };
  }
}

type Read = (name: string, optional?: boolean) => string | undefined;
type Kind = 'sale' | 'presale' | 'rental';
const KINDS: Record<string, Kind> = { a: 'sale', b: 'presale', c: 'rental' };

const number = (read: Read, name: string): number => {
  const value = parseSourceNumber(read(name), [], `實價登錄 ${name}`);
  return value!;
};
const numberOrNull = (read: Read, name: string): number | null => parseSourceNumber(read(name), [''], `實價登錄 ${name}`);

const commonOf = (read: Read, kind: Kind, countyCode: string, releaseCode: string, unreadable: Unreadable) => {
  const rental = kind === 'rental';
  const counts = /^土地(\d+)建物(\d+)車位(\d+)$/.exec(read(rental ? '租賃筆棟數' : '交易筆棟數')?.trim() ?? '');
  if (!counts) throw new Error(`實價登錄的筆棟數看不懂：「${read(rental ? '租賃筆棟數' : '交易筆棟數')}」。`);
  const transactionNo = text(read('編號'));
  if (!transactionNo) throw new Error('實價登錄有一列沒有編號。');
  return {
    transactionNo,
    releaseCode,
    countyCode,
    countyName: countyNameOf(countyCode)!,
    townshipName: township(read('鄉鎮市區')),
    transactionTarget: pick(TARGETS, read('交易標的'), '交易標的'),
    address: text(read('土地位置建物門牌')),
    landCount: Number(counts[1]),
    buildingCount: Number(counts[2]),
    parkingCount: Number(counts[3]),
    buildingType: pick(BUILDING_TYPES, read('建物型態'), '建物型態'),
    floorLabel: text(read(rental ? '租賃層次' : '移轉層次')),
    totalFloors: unreadable.read(read('總樓層數'), '總樓層數', floors),
    mainUse: text(read('主要用途')),
    mainMaterial: text(read('主要建材')),
    landAreaSqm: number(read, rental ? '土地面積平方公尺' : '土地移轉總面積平方公尺'),
    buildingAreaSqm: number(read, rental ? '建物總面積平方公尺' : '建物移轉總面積平方公尺'),
    bedroomCount: unreadable.read(read('建物現況格局-房'), '房數', rooms),
    livingRoomCount: unreadable.read(read('建物現況格局-廳'), '廳數', rooms),
    bathroomCount: unreadable.read(read('建物現況格局-衛'), '衛數', rooms),
    hasPartition: yesNo(read('建物現況格局-隔間'), '隔間'),
    hasManagementOrganization: yesNo(read('有無管理組織'), '有無管理組織'),
    urbanZoning: text(read('都市土地使用分區')),
    nonUrbanZoning: text(read('非都市土地使用分區')),
    nonUrbanLandUse: text(read('非都市土地使用編定')),
    parkingType: pick(PARKING_TYPES, read('車位類別'), '車位類別'),
    note: text(read('備註')),
  };
};

const priceOf = (read: Read, unreadable: Unreadable) => ({
  transactionDate: unreadable.read(read('交易年月日'), '交易日', rocDay),
  totalPriceNtd: number(read, '總價元'),
  pricePerSqm: numberOrNull(read, '單價元平方公尺'),
  // 0 是沒有車位，或有車位但沒另外寫，不是送的
  parkingAreaSqm: (read('車位移轉總面積平方公尺', true) === undefined ? numberOrNull(read, '車位移轉總面積(平方公尺)') : numberOrNull(read, '車位移轉總面積平方公尺')) || null,
  parkingPriceNtd: numberOrNull(read, '車位總價元') || null,
});

const cancellationOf = (raw: string | undefined): { cancelledDate: Date | null; cancellationScope: string | null } => {
  const value = text(raw);
  if (value === null) return { cancelledDate: null, cancellationScope: null };
  const latest = value
    .split(';')
    .map((part) => {
      const m = /^(\d{6,7})(全部|部分)解約$/.exec(part.trim());
      const date = m && rocDay(m[1]!);
      if (!date) throw new Error(`實價登錄的解約情形看不懂：「${value}」。`);
      return { cancelledDate: date, cancellationScope: m[2] === '全部' ? 'full' : 'partial' };
    })
    .sort((a, b) => a.cancelledDate.getTime() - b.cancelledDate.getTime());
  return latest.at(-1)!;
};

/** 一批（一個壓縮檔）的全部縣市檔；files 是檔名和內容，只看 <縣市字母>_lvr_land_<a|b|c>.csv。 */
export const parseRealEstateRelease = (releaseCode: string, files: { name: string; csv: () => string }[]): RealEstateReleasePoints => {
  const points: RealEstateReleasePoints = { sales: [], presales: [], rentals: [] };
  const unreadable = new Unreadable();
  for (const { name, csv } of files) {
    const m = /^([a-z])_lvr_land_([abc])\.csv$/i.exec(name);
    if (!m) continue;
    const countyCode = m[1]!.toUpperCase();
    if (!countyNameOf(countyCode)) throw new Error(`實價登錄出現沒看過的縣市代碼 ${countyCode}（${name}）。`);
    const kind = KINDS[m[2]!.toLowerCase()]!;
    for (const read of sourceRows(csv(), `${releaseCode} ${name}`)) {
      const common = commonOf(read, kind, countyCode, releaseCode, unreadable);
      if (kind === 'sale') {
        points.sales.push({
          ...common,
          ...priceOf(read, unreadable),
          completionDate: unreadable.read(read('建築完成年月'), '建築完成日', rocDay),
          mainBuildingAreaSqm: number(read, '主建物面積'),
          auxiliaryBuildingAreaSqm: number(read, '附屬建物面積'),
          balconyAreaSqm: number(read, '陽台面積'),
          hasElevator: yesNo(read('電梯'), '電梯'),
          transferNo: text(read('移轉編號')),
        });
      } else if (kind === 'presale') {
        points.presales.push({
          ...common,
          ...priceOf(read, unreadable),
          projectName: text(read('建案名稱', true)),
          unitLabel: text(read('棟及號', true)),
          ...cancellationOf(read('解約情形', true)),
        });
      } else {
        const [leaseStart, leaseEnd] = (text(read('租賃期間', true)) ?? '').split('~');
        points.rentals.push({
          ...common,
          leaseDate: unreadable.read(read('租賃年月日'), '租約簽訂日', rocDay),
          completionDate: unreadable.read(read('建築完成年月'), '建築完成日', rocDay),
          leaseStartDate: unreadable.read(leaseStart, '租期開始日', rocDay),
          leaseEndDate: unreadable.read(leaseEnd, '租期結束日', rocDay),
          rentalType: pick(RENTAL_TYPES, read('出租型態', true), '出租型態'),
          housingServiceType: pick(HOUSING_SERVICES, read('租賃住宅服務', true), '租賃住宅服務'),
          hasElevator: yesNo(read('有無電梯', true), '有無電梯'),
          hasFurniture: yesNo(read('有無附傢俱'), '有無附傢俱'),
          hasBuildingManager: yesNo(read('有無管理員', true), '有無管理員'),
          equipment: text(read('附屬設備', true)),
          monthlyRentNtd: number(read, '總額元'),
          rentPerSqm: numberOrNull(read, '單價元平方公尺'),
          parkingAreaSqm: numberOrNull(read, '車位面積平方公尺') || null,
          parkingRentNtd: numberOrNull(read, '車位總額元') || null,
        });
      }
    }
  }
  unreadable.check(releaseCode);
  return points;
};
