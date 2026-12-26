import { describe, expect, it } from 'vitest';
import { parseEstateGiftTaxBracket, parseIncomeTaxByGroup, parsePropertyTaxRate, parseVillageIncome } from '@/domains/annualIncomeTax/parser';
import { parseAnnualLifeExpectancy } from '@/domains/annualLifeExpectancy/parser';
import { parseLandValueAdjustment, parseUrbanLandPriceIndex } from '@/domains/landPrice/parser';
import { parseInsuranceMarket, parseInsuranceMarketIndicator } from '@/domains/monthlyInsuranceMarket/parser';
import { parseMonthlyTaxRevenue } from '@/domains/monthlyTaxRevenue/parser';
import {
  parseLaborInsuranceSalaryGrade,
  parseLaborPensionClaim,
  parseLaborPensionContributionGrade,
  parseLaborPensionWage,
  parseNationalPensionPremium,
  parseNationalPensionSupplement,
} from '@/domains/pension/parser';

// 都是 2026-12-26 真實檔案的列型
const day = (text: string) => new Date(`${text}T00:00:00Z`);

describe('退休金參數', () => {
  it('適用期間換成起迄日期，最新一段沒有結束日', () => {
    const points = parseLaborInsuranceSalaryGrade('序號,級數,適用期間起迄,月投保薪資金額,備註\n1,第1級,45年6月至49年1月,240,\n846,第11級,115年1月起,45800,');
    expect(points).toEqual([
      { effectiveFrom: day('1956-06-01'), effectiveTo: day('1960-01-31'), grade: 1, monthlyInsuredSalaryNtd: 240 },
      { effectiveFrom: day('2026-01-01'), effectiveTo: null, grade: 11, monthlyInsuredSalaryNtd: 45800 },
    ]);
    expect(() => parseLaborInsuranceSalaryGrade('序號,級數,適用期間起迄,月投保薪資金額,備註\n1,第1級,45年6月,240,')).toThrow('適用期間');
  });

  it('提繳分級的「起至」寫法，生效日對不上就丟錯', () => {
    const header = '適用期間起迄,級數,月提繳工資金額/月提繳執行業務所得金額,生效日,備註';
    expect(parseLaborPensionContributionGrade(`${header}\n114年1月起至114年12月,第1級,1500,1140101,`)[0]).toMatchObject({ effectiveFrom: day('2025-01-01'), effectiveTo: day('2025-12-31') });
    expect(() => parseLaborPensionContributionGrade(`${header}\n114年1月起至114年12月,第1級,1500,1130101,`)).toThrow('生效日');
  });

  it('國民年金費率換成 %，加計金額的西元年月', () => {
    const header =
      '保費年月起,保費年月迄,月投保金額,保險費率百分比,一般民眾每月自付保險費金額元,所得未達當年度最低生活費2倍/輕度身心障礙每月自付保險費金額元,所得未達當年度最低收活費1.5倍/中度身心障礙/中低收入戶每月自付保險費金額元,低收入戶/重度以上身心障礙每月自付保險費金額元';
    expect(parseNationalPensionPremium(`${header}\n100/4,101/12,17280,0.07,726,544,363,0\n115/1,,21103,0.105,1329,997,665,0`)).toEqual([
      { effectiveFrom: day('2011-04-01'), effectiveTo: day('2012-12-31'), monthlyInsuredAmountNtd: 17280, premiumRatePercent: 7, generalPremiumNtd: 726, lightReliefPremiumNtd: 544, moderateReliefPremiumNtd: 363, fullReliefPremiumNtd: 0 },
      { effectiveFrom: day('2026-01-01'), effectiveTo: null, monthlyInsuredAmountNtd: 21103, premiumRatePercent: 10.5, generalPremiumNtd: 1329, lightReliefPremiumNtd: 997, moderateReliefPremiumNtd: 665, fullReliefPremiumNtd: 0 },
    ]);
    expect(parseNationalPensionSupplement('序號,適用西元年月起,適用西元年月迄,加計金額,備註\n1,200810,201112,3000,')[0]).toEqual({ effectiveFrom: day('2008-10-01'), effectiveTo: day('2011-12-31'), monthlySupplementNtd: 3000 });
  });

  it('核發金額級距和年齡級距', () => {
    const header = '年度,金額級距,一次退休金核發筆數,續提退休金核發筆數,遺屬或指定請領人請領退休金核發筆數';
    expect(parseLaborPensionClaim(`${header}\n2025,50000以下,1,2,3\n2025,50000-99999,4,5,6\n2025,3000000以上,7,8,9`).map((p) => [p.amountFromNtd, p.amountToNtd])).toEqual([[0, 49999], [50000, 99999], [3000000, null]]);
    expect(parseLaborPensionWage('序號,年度,年齡級距,平均提繳工資金額,備註\n1,2025,未滿15歲,18062,\n2,2025,15─19歲,20000,\n12,2025,65歲以上,36532,').map((p) => p.ageGroup)).toEqual(['age_15_under', 'age_15_19', 'age_65_over']);
  });
});

describe('parseAnnualLifeExpectancy', () => {
  it('不收未滿一歲的月齡，早年沒有不分性別的數字', () => {
    expect(parseAnnualLifeExpectancy('"平均餘命","總計","男","女"\n"59年/ 0月",-,66.66,71.56\n"59年/ 0歲",-,66.66,71.56\n"114年/ 85歲以上",7.03,6.01,7.83')).toEqual([
      { year: 1970, age: 0, lifeExpectancyYears: null, maleLifeExpectancyYears: 66.66, femaleLifeExpectancyYears: 71.56 },
      { year: 2025, age: 85, lifeExpectancyYears: 7.03, maleLifeExpectancyYears: 6.01, femaleLifeExpectancyYears: 7.83 },
    ]);
  });
});

describe('保險市場', () => {
  const header =
    '年,月,總計_百萬元,年月增率,個人人壽保險_百萬元,個人健康保險_百萬元,個人傷害保險_百萬元,個人年金保險_百萬元,團體人壽保險_百萬元,團體健康保險_百萬元,團體傷害保險_百萬元,團體年金保險_百萬元,公告日期';
  const notes = '19,,,,,,20,,,,,,20260310,""\n2009,,2006559,4.57,1301359,210842,50026,424536,4215,8714,6867,,20250618\n註：1.,月之增減率,,,,,Note,,,,,,20260310\n資料來源,：財團法人,,,,,Source,,,,,,20260310';

  it('跳過頁碼、年度合計和附註，空白的險種不存列', () => {
    const points = parseInsuranceMarket(`${header}\n${notes}\n2009,01,170537,-17.97,117563,14700,3654,32995,362,704,559,,20250618`, 'life', 'premium');
    expect(points).toHaveLength(7);
    expect(points[0]).toEqual({ year: 2009, month: 1, insuranceType: 'life', measure: 'premium', insuranceLine: 'individual_life', amountMillionNtd: 117563 });
  });

  it('加總跟總計對不上、看不懂的列都丟錯', () => {
    expect(() => parseInsuranceMarket(`${header}\n2009,01,270537,-17.97,117563,14700,3654,32995,362,704,559,,20250618`, 'life', 'premium')).toThrow('加起來');
    expect(() => parseInsuranceMarket(`${header}\n98年,01,1,1,1,1,1,1,1,1,1,1,1`, 'life', 'premium')).toThrow('看不懂');
  });

  it('年度指標沒有繼續率的年份是 null', () => {
    const density = '年,保險密度總計_元,保險密度財產保險_元,保險密度人身保險_元,保險滲透度總計%,保險滲透度財產保險%,保險滲透度人身保險%,人壽保險及年金保險投保率%,人壽保險及年金保險普及率%,人壽保險及年金保險壽險平均分紅利率%,備註\n2002,43991,4504,39487,9.32,0.95,8.37,143.69,255.98,2.31,"資料來源：\n註：1."\n2025,124931,12311,112620,10.14,1.00,9.14,,,1.75,';
    const persistency = '年,保單繼續率第13個月件數,保單繼續率第13個月保額,保單繼續率第25個月件數,保單繼續率第25個月保額,備註\n2025,93.81,94.92,89.92,90.64,';
    const points = parseInsuranceMarketIndicator(density, persistency);
    expect(points[0]).toMatchObject({ year: 2002, policiesPerPopulationPercent: 143.69, persistency13mCountPercent: null });
    expect(points[1]).toMatchObject({ year: 2025, policiesPerPopulationPercent: null, persistency25mAmountPercent: 90.64 });
  });
});

describe('parseMonthlyTaxRevenue', () => {
  const items = ['總計', '關稅', '營利事業所得稅', '綜合所得稅', '遺產稅', '贈與稅', '貨物稅', '證券交易稅', '期貨交易稅', '菸酒稅', '特種貨物及勞務稅', '營業稅', '地價稅', '土地增值稅', '房屋稅', '使用牌照稅', '契稅', '印花稅', '娛樂稅', '房地合一稅合計', '房地合一稅(營利事業)', '房地合一稅(個人)'];
  const row = (label: string, total: number, deed: number) => `"${label}",${items.map((item) => (item === '總計' ? total : item === '契稅' ? deed : '－')).join(',')}`;
  const csv = (...rows: string[]) => [`"地區別",${items.map((i) => `"${i}"`).join(',')}`, ...rows].join('\n');

  it('不收全國、年度和改制前的舊縣市，沒有的稅目不存列', () => {
    const points = parseMonthlyTaxRevenue(csv(row('90年/ 總計', 1, 1), row('115年 (1~11月)/ 總計', 1, 1), row('90年 1月/ 總計', 30_000, 7_000), row('90年 1月/ 臺中市(改制後)', 20_000, 7_000), row('90年 1月/ 臺中縣(改制前)', 20_000, 7_000), row('90年 1月/ 其他', 10_000, 0)));
    expect(points.map((p) => [p.regionName, p.countyCode, p.taxItem, p.amountThousandNtd])).toEqual([
      ['臺中市', 'B', 'total', 20_000],
      ['臺中市', 'B', 'deed_tax', 7_000],
      ['其他', null, 'total', 10_000],
      ['其他', null, 'deed_tax', 0],
    ]);
  });

  it('各地區加總跟全國對不上就丟錯，已知錯誤的 2003-10 只丟掉那四項', () => {
    expect(() => parseMonthlyTaxRevenue(csv(row('90年 1月/ 總計', 30_000, 7_000), row('90年 1月/ 臺中市(改制後)', 90_000, 7_000)))).toThrow('加起來');
    expect(parseMonthlyTaxRevenue(csv(row('92年 10月/ 總計', 30_000, 7_000), row('92年 10月/ 臺中市(改制後)', 90_000, 7_000))).map((p) => p.taxItem)).toEqual(['deed_tax']);
  });
});

describe('所得和稅率', () => {
  it('村里所得拆出縣市和鄉鎮市區', () => {
    const csv = '鄉鎮市區,村里,納稅單位(戶),綜合所得總額,平均數,中位數,第一分位數,第三分位數,標準差,變異係數\n"臺北市松山區","合計","1427","1782134","1249","823","433","1559","1609.98","128.92"';
    expect(parseVillageIncome(csv, 2012)[0]).toEqual({ year: 2012, countyCode: 'A', countyName: '臺北市', townshipName: '松山區', villageName: '合計', taxUnitCount: 1427, totalIncomeThousandNtd: 1782134, averageIncomeThousandNtd: 1249, medianIncomeThousandNtd: 823, p25IncomeThousandNtd: 433, p75IncomeThousandNtd: 1559 });
  });

  it('所得淨額級距換成元，各組戶數要等於合計', () => {
    const header = '級距：萬元,納稅單位,綜合所得總額,所得淨額金額,所得淨額百分比,應納稅額金額,應納稅額百分比,稅後所得金額,稅後所得百分比,平均稅率,有效稅率';
    const body = 'NET=0,10,5,0,"0.00",0,"0.00",5,"100.00","0.00","0.00"\n0-56,20,9,3,"28.77",2,"1.44",7,"98.56","5.00","1.44"\n1000以上,1,8,7,"94.83",6,"34.22",2,"65.78","36.08","34.22"';
    const points = parseIncomeTaxByGroup(`${header}\n${body}\n合計,31,22,10,"45.90",8,"5.79",14,"94.21","12.62","5.79"`, 2023, 'net_income_bracket');
    expect(points.map((p) => [p.groupOrder, p.groupKey, p.netIncomeFromNtd, p.netIncomeToNtd])).toEqual([[1, 'no_taxable_income', 0, 0], [2, '0_560000', 0, 560_000], [3, '10000000_over', 10_000_000, null]]);
    expect(points[1]).toMatchObject({ taxUnitCount: 20, netIncomeThousandNtd: 3, taxPayableThousandNtd: 2, averageTaxRatePercent: 5, effectiveTaxRatePercent: 1.44 });
    expect(() => parseIncomeTaxByGroup(`${header}\n${body}\n合計,99,22,10,"45.90",8,"5.79",14,"94.21","12.62","5.79"`, 2023, 'net_income_bracket')).toThrow('合計');
  });

  it('遺贈稅的三種適用期間寫法，贈與稅沒有扣除額', () => {
    const header =
      '項目,適用期間,免稅額,不計入遺產總額之金額 - 被繼承人日常生活必需之器具及用具,不計入遺產總額之金額 - 被繼承人職業上之工具,遺產稅扣除額 - 配偶扣除額,遺產稅扣除額 - 直系血親卑親屬扣除額,遺產稅扣除額 - 父母扣除額,遺產稅扣除額 - 重度以上身心障礙特別扣除額,遺產稅扣除額 - 受被繼承人扶養之兄弟姊妹，祖父母扣除額,遺產稅扣除額 - 喪葬費扣除額,稅率,遺產或贈與淨額下限,遺產或贈與淨額上限';
    const points = parseEstateGiftTaxBracket(
      `${header}\n遺產稅-扣免額、課稅級距金額及稅率,84年度~94年度(84年修法增訂隨物價指數調整),7000000,720000,400000,4000000,400000,1000000,5000000,400000,1000000,0.02,0,600000\n遺產稅-扣免額、課稅級距金額及稅率,98年1月23日~102年度(98年修法調整),12000000,1,1,1,1,1,1,1,1,0.1,0,-\n贈與稅-扣免額、課稅級距金額及稅率,113年度(112年公告調整),2440000,0,0,0,0,0,0,0,0,0.1,0,25000000\n贈與稅-扣免額、課稅級距金額及稅率,114年1月1日起(113年公告調整),2440000,0,0,0,0,0,0,0,0,0.1,0,28110000\n贈與稅-扣免額、課稅級距金額及稅率,114年1月1日起(113年公告調整),2440000,0,0,0,0,0,0,0,0,0.2,56210001,∞`
    );
    expect(points.map((p) => [p.taxType, p.effectiveFrom, p.effectiveTo, p.bracketOrder, p.taxRatePercent, p.netAmountToNtd])).toEqual([
      ['estate_tax', day('1995-01-01'), day('2005-12-31'), 1, 2, 600_000],
      ['estate_tax', day('2009-01-23'), day('2013-12-31'), 1, 10, null],
      ['gift_tax', day('2024-01-01'), day('2024-12-31'), 1, 10, 25_000_000],
      ['gift_tax', day('2025-01-01'), null, 1, 10, 28_110_000],
      ['gift_tax', day('2025-01-01'), null, 2, 20, null],
    ]);
    expect(points[0]!.spouseDeductionNtd).toBe(4_000_000);
    expect(points[2]!.spouseDeductionNtd).toBeNull();
  });

  it('房屋稅一項拆成新舊兩段，表頭變了就丟錯', () => {
    const header = '房屋使用情形,稅率下限(103年6月6日至113年6月30日),稅率上限(103年6月6日至113年6月30日),稅率下限(113年7月1日起),稅率上限(113年7月1日起)';
    expect(parsePropertyTaxRate(`${header}\n住家用-其他住家用,0.015,0.036,0.02,0.048`, 'house_tax').map((p) => [p.effectiveFrom, p.effectiveTo, p.minRatePercent, p.maxRatePercent])).toEqual([
      [day('2014-06-06'), day('2024-06-30'), 1.5, 3.6],
      [day('2024-07-01'), null, 2, 4.8],
    ]);
    expect(() => parsePropertyTaxRate(`${header},稅率下限(118年1月1日起)\n`, 'house_tax')).toThrow('修法');
  });
});

describe('地價', () => {
  it('還沒有指數的期別不存列，全國留著但沒有代碼', () => {
    const csv = '"都市地價指數","總指數","住宅區","商業區","工業區"\n"98上半年/ 新北市",-,-,-,-\n"107下半年/ 區域別總計",92.47,-,-,-\n"114下半年/ 連江縣",101.13,101.22,100.68,-';
    expect(parseUrbanLandPriceIndex(csv)).toEqual([
      { year: 2018, half: 2, regionName: '全國', countyCode: null, indexValue: 92.47, residentialIndexValue: null, commercialIndexValue: null, industrialIndexValue: null },
      { year: 2025, half: 2, regionName: '連江縣', countyCode: 'Z', indexValue: 101.13, residentialIndexValue: 101.22, commercialIndexValue: 100.68, industrialIndexValue: null },
    ]);
  });

  it('調幅照欄序對縣市，欄序變了就丟錯', () => {
    const header =
      'Year,Nationwide_AnnualGrowthRate,New_Taipei_AnnualGrowthRate,Taipei_AnnualGrowthRate,Taoyuan_AnnualGrowthRate,Taichung_AnnualGrowthRate,Tainan_AnnualGrowthRate,Kaohsiung_AnnualGrowthRate,Yilan_County,Hsinchu_County,Miaoli_County,Changhua_County,Nantou_County,Yunlin_County,Chiayi_County,Pingtung_County,Taitung_County,Hualien_County,Penghu_County,Keelung_City,Hsinchu_City,Chiayi_City,Kinmen_County,Lienchiang County';
    const row = `2026,1.9,4.76,-0.31,${Array(20).fill('1').join(',')}`;
    const points = parseLandValueAdjustment(`${header}\n${row}`, 'announced_current_land_value');
    expect(points).toHaveLength(23);
    expect(points[2]).toEqual({ year: 2026, valueType: 'announced_current_land_value', regionName: '臺北市', countyCode: 'A', changePercent: -0.31 });
    expect(() => parseLandValueAdjustment(`${header.replace('New_Taipei_AnnualGrowthRate,Taipei_AnnualGrowthRate', 'Taipei_AnnualGrowthRate,New_Taipei_AnnualGrowthRate')}\n${row}`, 'announced_land_value')).toThrow('表頭');
  });
});
