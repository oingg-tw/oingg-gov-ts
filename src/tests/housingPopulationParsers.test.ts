import { describe, expect, it } from 'vitest';
import { parseMonthlyBuildingStart } from '@/domains/monthlyBuildingStart/parser';
import { parseMonthlyConsumerLoanBalance } from '@/domains/monthlyConsumerLoanBalance/parser';
import { parseMonthlyOwnershipRegistration } from '@/domains/monthlyOwnershipRegistration/parser';
import { parseMonthlyTaipeiHousingPriceIndex } from '@/domains/monthlyTaipeiHousingPriceIndex/parser';
import { parseRisCsv, TownshipAggregator } from '@/domains/monthlyTownshipPopulation/parser';
import { assertRecent, parseMonthlyYouthHomeLoan } from '@/domains/monthlyYouthHomeLoan/parser';

describe('parseMonthlyOwnershipRegistration', () => {
  const items = ['登記項目總計', '所有權第一次登記', '移轉登記', '買賣', '拍賣', '繼承', '贈與', '夫妻贈與', '徵收', '交換', '共有物分割', '信託', '法院判決、調解、和解', '其他'];
  const values = ['5,17.75', '2,10.25', '3,7.50', '3,7.50', ...Array(10).fill('-,-')];
  const withSale = (sale: string) => values.map((v, i) => (i === 3 ? sale : v));
  const csv = (counts: string[]) =>
    ['建物所有權登記,棟數_棟,面積_平方公尺', ...['區域別總計', '臺北市'].flatMap((region) => items.map((item, i) => `"115年 10月/ ${region}/ ${item}",${counts[i]}`))].join('\n');

  it('不存全國和合計，"-" 存 0，縣市補上代碼', () => {
    const points = parseMonthlyOwnershipRegistration(csv(values), 'building');
    expect(points).toHaveLength(12);
    expect(points[0]).toEqual({ year: 2026, month: 10, propertyType: 'building', countyCode: 'A', countyName: '臺北市', registrationType: 'first_registration', registrationCount: 2, areaSqm: 10.25 });
    expect(points[2]).toMatchObject({ registrationType: 'auction', registrationCount: 0, areaSqm: 0 });
  });

  it('筆數要完全相等，面積容許來源的尾差', () => {
    expect(() => parseMonthlyOwnershipRegistration(csv(withSale('3,7.47')), 'building')).not.toThrow();
    expect(() => parseMonthlyOwnershipRegistration(csv(withSale('3,9.50')), 'building')).toThrow('不等於合計');
    expect(() => parseMonthlyOwnershipRegistration(csv(withSale('2,7.50')), 'building')).toThrow('不等於合計');
  });
});

describe('parseMonthlyBuildingStart', () => {
  const csv = (rows: string[]) => ['建築物開工統計,件數(件),棟數(棟),總樓地板面積(平方公尺),工程造價(千元)', ...rows].join('\n');

  it('不是縣市的單位代碼是 null，沒看過的地區和對不上的合計都丟錯', () => {
    const points = parseMonthlyBuildingStart(csv(['115年 10月/ 區域別總計,3,4,500,6000', '115年 10月/ 臺中市,2,3,400,5000', '115年 10月/ 國家公園,1,1,100,1000']));
    expect(points.map((p) => [p.countyName, p.countyCode, p.startCount])).toEqual([['臺中市', 'B', 2], ['國家公園', null, 1]]);
    expect(() => parseMonthlyBuildingStart(csv(['115年 10月/ 區域別總計,1,1,1,1', '115年 10月/ 臺中縣,1,1,1,1']))).toThrow('沒看過的地區');
    expect(() => parseMonthlyBuildingStart(csv(['115年 10月/ 區域別總計,2,1,1,1', '115年 10月/ 臺中市,1,1,1,1']))).toThrow('不等於全國合計');
  });
});

describe('parseMonthlyTaipeiHousingPriceIndex', () => {
  it('萬元換成元', () => {
    const header =
      '住宅價格月指數類別,期別,月指數,季移動平均數,半年移動平均數,月指數變動率,季移動平均數變動率,半年移動平均數變動率,標準住宅總價（新台幣萬元）,標準住宅單價（新台幣萬元每坪）';
    expect(parseMonthlyTaipeiHousingPriceIndex(`${header}\n全市大樓,115/09,131.57,1,1,1,1,1,2116.29,70.57`)).toEqual([
      { year: 2026, month: 9, housingType: 'high_rise', indexValue: 131.57, standardTotalPriceNtd: 21_162_900, standardUnitPriceNtdPerPing: 705_700 },
    ]);
  });
});

describe('parseMonthlyConsumerLoanBalance', () => {
  const names = ['消費者貸款-小計', '消費者貸款-購置住宅貸款', '消費者貸款-房屋修繕貸款', '消費者貸款-汽車貸款', '消費者貸款-機關團體職工福利貸款', '消費者貸款-其他個人消費性貸款', '消費者貸款-信用卡循環信用餘額', '建築貸款'];
  const header = ['期間', ...names.flatMap((n) => [`${n}-原始值`, `${n}-年增率`])].join(',');

  it('還沒有資料的項目不存列，小計對不上就丟錯', () => {
    const points = parseMonthlyConsumerLoanBalance(`${header}\n1990M01,150,2.5,100,-,20,1,10,1,10,1,10,1,-,-,70,1`);
    expect(points).toHaveLength(7);
    expect(points[1]).toEqual({ year: 1990, month: 1, loanType: 'mortgage', balanceMillionNtd: 100, yoyChangePercent: null });
    expect(() => parseMonthlyConsumerLoanBalance(`${header}\n1990M01,250,2.5,100,-,20,1,10,1,10,1,10,1,-,-,70,1`)).toThrow('差 100');
  });
});

describe('parseMonthlyYouthHomeLoan', () => {
  const loan = '青年安心成家貸款';
  const header = `項次,資料所屬年度,資料所屬月份,銀行名稱,${loan}_受理情形_本月_戶數,${loan}_受理情形_本月_金額(新臺幣億元),${loan}_受理情形__本月止累計_戶數（1）,${loan}_受理情形_本月止累計_金額(新臺幣億元)（2）,${loan}_撥貸情形_本月_戶數,${loan}_撥貸情形_本月_金額(新臺幣億元),${loan}_撥貸情形_本月止累計_戶數（3）,${loan}_撥貸情形_本月止累計_金額(新臺幣億元)（4）,${loan}_撥貸占受理比率_本月止累計_戶數_%(3)/(1),${loan}_撥貸占受理比率_本月止累計_金額_%(4)/(2)`;
  const points = parseMonthlyYouthHomeLoan(`${header}\n1,115,10,臺灣銀行,100,8.29,2000,150.5,90,7.1,1800,140,90,93`);

  it('億元換成百萬元，不留浮點誤差', () => {
    expect(points[0]).toMatchObject({ year: 2026, month: 10, bankName: '臺灣銀行', appliedCount: 100, appliedAmountMillionNtd: 829, disbursedAmountMillionNtd: 710, cumulativeDisbursedAmountMillionNtd: 14_000 });
  });

  it('超過四個月沒有新月份就當成停更', () => {
    expect(() => assertRecent(points, new Date('2027-02-28'))).not.toThrow();
    expect(() => assertRecent(points, new Date('2027-03-01'))).toThrow('可能停更');
    expect(() => assertRecent([], new Date('2026-12-26'))).toThrow('可能停更');
  });
});

describe('TownshipAggregator', () => {
  const ages = Array.from({ length: 101 }, (_, age) => (age === 100 ? 'people_age_100up' : `people_age_${String(age).padStart(3, '0')}`));
  const village = (code: string, name: string) => ({ statistic_yyymm: '11511', district_code: code, site_id: '新北市板橋區', village: name });
  const population = (code: string, name: string, over = {}) => ({
    ...village(code, name),
    household_no: '3',
    people_total: '3',
    people_total_m: '1',
    people_total_f: '2',
    ...Object.fromEntries(ages.flatMap((age) => [[`${age}_m`, age === 'people_age_009' ? '1' : '0'], [`${age}_f`, age === 'people_age_100up' ? '2' : '0']])),
    ...over,
  });
  const vitals = (code: string, name: string) => ({ ...village(code, name), birth_total: '1', death_total: '2', marry_pair: '3', divorce_pair: '4' });

  it('村里加總到鄉鎮市區，十歲一層加起來等於總人口', () => {
    const month = new TownshipAggregator(2026, 11);
    month.addPopulation([population('65000010001', '留侯里'), population('65000010002', '流芳里')]);
    month.addVitals([vitals('65000010001', '留侯里'), vitals('65000010002', '流芳里')]);
    expect(month.result()).toEqual([
      expect.objectContaining({ townshipCode: '65000010', countyCode: 'F', countyName: '新北市', townshipName: '板橋區', householdCount: 6, populationTotal: 6, populationAge0To9: 2, populationAge80Over: 4, populationAge0To14: 2, populationAge65Over: 4, birthCount: 2, deathCount: 4, oppositeSexMarriageCount: 6, sameSexMarriageCount: null, oppositeSexDivorceCount: 8, sameSexDivorceCount: null }),
    ]);
  });

  it('高雄三民一、三民二併回三民區，同性對數分開存', () => {
    const month = new TownshipAggregator(2026, 11);
    const at = (code: string, site: string) => ({ district_code: code, site_id: site });
    month.addPopulation([population('', '甲里', at('64000051001', '高雄市三民一')), population('', '乙里', at('64000052001', '高雄市三民二'))]);
    const header =
      '統計年月,區域別代碼,區域別,村里名稱,出生數,出生數-男,出生數-女,死亡數,死亡數-男,死亡數-女,結婚對數_異性,結婚對數_同性,結婚對數_同性_男,結婚對數_同性_女,離婚對數_異性,離婚對數_同性,離婚對數_同性_男,離婚對數_同性_女';
    month.addVitals(parseRisCsv(`${header}\n11511,64000051001,高雄市三民一,甲里,1,0,1,2,1,1,3,4,0,4,5,6,6,0\n11511,64000052001,高雄市三民二,乙里,1,0,1,2,1,1,3,4,0,4,5,6,6,0`));
    expect(month.result()).toEqual([
      expect.objectContaining({ townshipCode: '64000050', countyCode: 'E', townshipName: '三民區', populationTotal: 6, birthCount: 2, deathCount: 4, oppositeSexMarriageCount: 6, sameSexMarriageCount: 8, oppositeSexDivorceCount: 10, sameSexDivorceCount: 12 }),
    ]);
  });

  it('年齡加總不對、村里重複或兩份的村里不一樣都丟錯', () => {
    const month = new TownshipAggregator(2026, 11);
    expect(() => month.addPopulation([population('65000010001', '留侯里', { people_total_f: '1' })])).toThrow('不等於總人數');
    month.addVitals([vitals('65000010001', '留侯里')]);
    expect(() => month.addVitals([vitals('65000010001', '留侯里')])).toThrow('村里重複');
    month.addVitals([vitals('65000010002', '流芳里')]);
    month.addPopulation([population('65000010009', '百壽里')]);
    expect(() => month.result()).toThrow('村里不一樣');
  });

  it('剛裁併、數字全 0 的里不影響，沒有出生死亡資料的里要丟錯', () => {
    const month = new TownshipAggregator(2026, 11);
    month.addPopulation([population('65000010001', '留侯里')]);
    month.addVitals([vitals('65000010001', '留侯里'), { ...vitals('65000010002', '流芳里'), birth_total: '0', death_total: '0', marry_pair: '0', divorce_pair: '0' }]);
    expect(month.result()).toHaveLength(1);
    month.addPopulation([population('65000010003', '赤松里')]);
    expect(() => month.result()).toThrow('65000010003');
  });

  it('平臺檔案的中文欄名換成 API 的欄名', () => {
    expect(parseRisCsv('統計年月,區域別代碼,區域別,村里,戶數,人口數-女,9歲-男,100歲以上-女\n11308,65000010001,新北市板橋區,留侯里,708,881,3,2')).toEqual([
      { statistic_yyymm: '11308', district_code: '65000010001', site_id: '新北市板橋區', village: '留侯里', household_no: '708', people_total_f: '881', people_age_009_m: '3', people_age_100up_f: '2' },
    ]);
  });
});
