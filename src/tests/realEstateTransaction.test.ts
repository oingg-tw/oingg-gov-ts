import AdmZip from 'adm-zip';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { parseRealEstateRelease } from '@/domains/realEstateTransaction/parser';
import { ingestRealEstateTransaction } from '@/domains/realEstateTransaction/service';
import { fetchUpstream } from '@/shared/bronze';
import { recordIngestionRun } from '@/shared/ingestionRun';
import { upsertRows } from '@/shared/upsertRows';

vi.mock('@/shared/bronze', () => ({ fetchUpstream: vi.fn(), isReplay: () => false }));
vi.mock('@/shared/upsertRows', () => ({ upsertRows: vi.fn(async () => ({ inserted: 0, updated: 0 })) }));
vi.mock('@/shared/ingestionRun', () => ({ recordIngestionRun: vi.fn() }));
const db = vi.hoisted(() => {
  const table = () => ({ findMany: vi.fn(async (): Promise<object[]> => []), upsert: vi.fn() });
  return { realEstateSale: table(), realEstatePresale: table(), realEstateRental: table(), realEstateRelease: table() };
});
vi.mock('@/adapters/prisma/index', () => ({ default: db }));

// 樣本是內政部檔案裡的真實資料列（115S3、102S1、110S4、115S2）；標「改過」的只動了要測的那一格。
const COMMON = '鄉鎮市區,交易標的,土地位置建物門牌,土地移轉總面積平方公尺,都市土地使用分區,非都市土地使用分區,非都市土地使用編定,交易年月日,交易筆棟數,移轉層次,總樓層數,建物型態,主要用途,主要建材,建築完成年月,建物移轉總面積平方公尺,建物現況格局-房,建物現況格局-廳,建物現況格局-衛,建物現況格局-隔間,有無管理組織,總價元,單價元平方公尺,車位類別,車位移轉總面積平方公尺,車位總價元,備註,編號';
const SALE_HEADER = `${COMMON},主建物面積,附屬建物面積,陽台面積,電梯,移轉編號`;
const ENGLISH = 'The villages and towns urban district,transaction sign';
const XINYI = '信義區,房地(土地+建物)+車位,臺北市信義區信義路五段１１５號十三樓之１,8.07,都市：其他:特定業務區(信義計畫特定專用區)。,,,1150802,土地1建物1車位1,十三層,十九層,住宅大樓(11層含以上有電梯),住家用,鋼筋混凝土造,0980702,85.87,1,1,1,有,有,19900000,238364,坡道平面,14.97,3000000,陽臺外推；,RPQNMLNKQHLGFDA08DA,27.51,1.28,3.82,有,0021';
const TAITUNG_PARKING = '台東市,車位,臺東縣台東市詳使用執照附表,0.0,,,,1150806,土地0建物1車位3,,,其他,,,,12.93,0,0,0,無,有,2250000,,升降機械,12.93,0,建物坐落地號：台東段1823地號；僅車位交易；,RPPNMLQJQHLGFAV37DA,0.0,0.0,0.0,有,';
const csv = (...lines: string[]) => lines.map((line) => `${line}\r\n`).join('');
const parse = (code: string, files: Record<string, string>) => parseRealEstateRelease(code, Object.entries(files).map(([name, content]) => ({ name, csv: () => content })));

describe('parseRealEstateRelease', () => {
  it('reads sales, skips the English header and keeps an unstated parking price null', () => {
    const { sales } = parse('115S3', { 'a_lvr_land_a.csv': csv(SALE_HEADER, ENGLISH, XINYI), 'v_lvr_land_a.csv': csv(SALE_HEADER, ENGLISH, TAITUNG_PARKING), 'a_lvr_land_a_park.csv': '不看' });
    expect(sales).toHaveLength(2);
    expect(sales[0]).toMatchObject({
      transactionNo: 'RPQNMLNKQHLGFDA08DA',
      releaseCode: '115S3',
      countyCode: 'A',
      countyName: '臺北市',
      transactionTarget: 'land_building_parking',
      transactionDate: new Date('2026-08-02'),
      completionDate: new Date('2009-07-02'),
      parkingCount: 1,
      totalFloors: 19,
      buildingType: 'high_rise',
      totalPriceNtd: 19900000,
      pricePerSqm: 238364,
      parkingType: 'ramp_flat',
      parkingPriceNtd: 3000000,
      hasElevator: true,
      transferNo: '0021',
    });
    expect(sales[1]).toMatchObject({ townshipName: '臺東市', transactionTarget: 'parking', pricePerSqm: null, parkingPriceNtd: null, parkingAreaSqm: 12.93, completionDate: null, transferNo: null });
  });

  it('accepts the older parking-area header and files without an elevator value', () => {
    const old = '文山區,房地(土地+建物)+車位,台北市文山區興隆路四段145巷25號7樓之2,16.4,住,,,1011012,土地1建物1車位1,七層,十四層,住宅大樓(11層含以上有電梯),住家用,鋼筋混凝土造,0891122,92.71,2,2,1,有,有,13550000,146147,坡道機械,17.45,0,,RPQNMLMJJIHFFAA98CA,49.09,0.0,6.07,,';
    const { sales } = parse('102S1', { 'A_LVR_LAND_A.CSV': csv(SALE_HEADER.replace('車位移轉總面積平方公尺', '車位移轉總面積(平方公尺)'), old) });
    expect(sales[0]).toMatchObject({ totalFloors: 14, parkingAreaSqm: 17.45, parkingPriceNtd: null, hasElevator: null });
  });

  it('treats a stray quote or comma in the unit label as text, and takes the last cancellation', () => {
    const presale = '中山區,房地(土地+建物)+車位,臺北市中山區建國北路一段52號,6.65,商,,,1100907,土地2建物1車位1,九層,15,住宅大樓(11層含以上有電梯),住家用,鋼筋混凝土造,,83.94,2,2,1,有,無,23760000,298183,升降機械,11.3,2100000,';
    const { presales } = parse('115S2', {
      'a_lvr_land_b.csv': csv(
        `${COMMON},建案名稱,棟及號,解約情形`,
        `${presale},RPPNMLPKRHGGFCA67CB,藏美寓,B棟"1-9F號,`,
        `${presale},改過的第二筆,藏美寓,A1,9F\u0000號,1150414部分解約;1150501全部解約`
      ),
    });
    expect(presales).toHaveLength(2);
    expect(presales[0]).toMatchObject({ projectName: '藏美寓', unitLabel: 'B棟"1-9F號', cancelledDate: null, cancellationScope: null });
    expect(presales[1]).toMatchObject({ unitLabel: 'A1,9F號', cancelledDate: new Date('2026-05-01'), cancellationScope: 'full' });
  });

  it('reads the lease period and housing service of rentals', () => {
    const header = '鄉鎮市區,交易標的,土地位置建物門牌,土地面積平方公尺,都市土地使用分區,非都市土地使用分區,非都市土地使用編定,租賃年月日,租賃筆棟數,租賃層次,總樓層數,建物型態,主要用途,主要建材,建築完成年月,建物總面積平方公尺,建物現況格局-房,建物現況格局-廳,建物現況格局-衛,建物現況格局-隔間,有無管理組織,有無附傢俱,總額元,單價元平方公尺,車位類別,車位面積平方公尺,車位總額元,備註,編號,出租型態,有無管理員,租賃期間,有無電梯,附屬設備,租賃住宅服務';
    const row = '文山區,租賃房屋,臺北市文山區秀明路一段１０３巷９弄１號五樓,0.0,,,,1150512,土地0建物1車位0,整棟租賃,6,華廈(10層含以下有電梯),住家用,鋼筋混凝土造,0830906,91.87,3,2,2,有,有,有,24000,261,,0.0,0,管理費每個月500元不包含在租金內。,RPRNMLNKNHLGFAA67CC,整棟(戶)出租,無,1150515~1180514,有,冷氣、熱水器、瓦斯或天然氣,社會住宅包租轉租';
    const { rentals } = parse('115S3', { 'a_lvr_land_c.csv': csv(header, ENGLISH, row) });
    expect(rentals[0]).toMatchObject({ leaseDate: new Date('2026-05-12'), leaseStartDate: new Date('2026-05-15'), leaseEndDate: new Date('2029-05-14'), rentalType: 'whole_unit', housingServiceType: 'social_sublet', monthlyRentNtd: 24000, hasBuildingManager: false, hasFurniture: true, parkingType: null });
  });

  it('stores impossible dates and room counts as null, but throws once they are common or a category is new', () => {
    const bad = XINYI.replace('0980702', '0980700').replace(',85.87,1,', ',85.87,2123122122,').replace('十九層', '一百零二層');
    expect(parse('115S3', { 'a_lvr_land_a.csv': csv(SALE_HEADER, bad) }).sales[0]).toMatchObject({ completionDate: null, bedroomCount: null, totalFloors: 102 });
    expect(() => parse('115S3', { 'a_lvr_land_a.csv': csv(SALE_HEADER, ...Array<string>(21).fill(bad)) })).toThrow('房數有 21／21 筆看不懂');
    expect(() => parse('115S3', { 'a_lvr_land_a.csv': csv(SALE_HEADER, XINYI.replace('坡道平面', '塔樓')) })).toThrow('車位類別出現沒看過的寫法「塔樓」');
    expect(() => parse('115S3', { 'a_lvr_land_a.csv': csv(SALE_HEADER, `${XINYI},多一欄`) })).toThrow('有一列是 34 欄，表頭是 33 欄');
  });
});

describe('ingestRealEstateTransaction', () => {
  const zip = new AdmZip();
  zip.addFile('a_lvr_land_a.csv', Buffer.from(csv(SALE_HEADER, XINYI, TAITUNG_PARKING)));
  const pages: Record<string, Buffer> = {
    DownloadSeason_ajax_list: Buffer.from('<option value="115S4"><option value="115S3">'),
    DownloadHistory_ajax_list: Buffer.from(`onclick="downloadLast('20270101')" onclick="downloadLast('20261221')"`),
  };
  const downloaded = () => vi.mocked(fetchUpstream).mock.calls.map(([url]) => /(?:season|history&fileName)=(\w+)/.exec(url)?.[1]).filter(Boolean);
  const loaded = (...codes: string[]) => db.realEstateRelease.findMany.mockResolvedValueOnce(codes.map((releaseCode) => ({ releaseCode })));

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(fetchUpstream).mockImplementation(async (url) => ({ ok: true, status: 200, headers: new Headers(), body: (pages[url.split('/').at(-1)!] ?? zip.toBuffer()) as Buffer<ArrayBuffer> }));
  });

  it('loads what is missing in publication order, seasons after the last ten-day file they contain', async () => {
    loaded();
    await expect(ingestRealEstateTransaction()).resolves.toEqual({ success: true, totalPoints: 8, releases: ['115S3', '20261221', '115S4', '20270101'], remaining: 0 });
    expect(downloaded()).toEqual(['115S3', '20261221', '115S4', '20270101']);
    expect(recordIngestionRun).toHaveBeenCalledWith({ dataset: 'v_real_estate_sales', status: 'success', dataDate: new Date('2027-01-01'), rowCount: 8 });
  });

  it('does not let a late season overwrite rows corrected by a newer ten-day file', async () => {
    loaded('115S3', '20261221', '20270101');
    db.realEstateSale.findMany.mockResolvedValueOnce([{ transactionNo: 'RPQNMLNKQHLGFDA08DA' }]);
    await ingestRealEstateTransaction();
    expect(downloaded()).toEqual(['115S4']);
    expect(db.realEstateSale.findMany).toHaveBeenCalledWith({ where: { releaseCode: { in: ['20270101'] } }, select: { transactionNo: true } });
    expect(upsertRows).toHaveBeenCalledWith('RealEstateSale', ['transactionNo'], [expect.objectContaining({ transactionNo: 'RPPNMLQJQHLGFAV37DA' })], 500, ['releaseCode']);
  });

  it('checks the newest ten-day file again when nothing is new', async () => {
    loaded('115S3', '115S4', '20261221', '20270101');
    await expect(ingestRealEstateTransaction()).resolves.toMatchObject({ success: true, releases: ['20270101'] });
  });

  it('records a failure when the download page no longer lists anything', async () => {
    vi.mocked(fetchUpstream).mockResolvedValue({ ok: true, status: 200, headers: new Headers(), body: Buffer.from('<html></html>') as Buffer<ArrayBuffer> });
    await expect(ingestRealEstateTransaction()).resolves.toMatchObject({ success: false, error: expect.stringContaining('網站可能改版了') });
    expect(recordIngestionRun).toHaveBeenCalledWith({ dataset: 'v_real_estate_sales', status: 'failed', dataDate: null, rowCount: 0 });
  });
});
