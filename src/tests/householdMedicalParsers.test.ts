import { describe, expect, it } from 'vitest';
import { parseHouseholdFinance, parseHouseholdSpendingShare } from '@/domains/annualHouseholdFinance/parser';
import { parseHospitalSelfPayDevicePrice, parseNhiMedicalServiceFee } from '@/domains/medicalFee/parser';

// 都是 2026-12-26 真實檔案的列型
describe('家庭收支', () => {
  const header = '"年","臺灣地區-元","單人家庭-元","夫婦家庭-元","單親家庭-元","核心家庭-元","祖孫家庭-元","三代家庭-元","其他家庭-元"';
  const file = (...values: number[]) => `${header}\n"2025",${values.map((v) => `"${v}"`).join(',')}`;
  const files = {
    disposableIncome: file(1210367, 578086, 970519, 1034583, 1656448, 916024, 1707929, 1229939),
    consumption: file(920397, 460598, 763187, 784034, 1218669, 786311, 1339169, 925003),
    nonConsumption: file(246358, 115436, 181372, 189629, 374771, 125049, 310855, 237242),
    savings: file(289970, 117488, 207332, 250549, 437779, 129713, 368760, 304936),
  };

  it('四個檔合成一列', () => {
    const points = parseHouseholdFinance(files, 'family_type');
    expect(points).toHaveLength(8);
    expect(points[3]).toEqual({ year: 2025, groupType: 'family_type', groupKey: 'single_parent', disposableIncomeNtd: 1034583, consumptionNtd: 784034, nonConsumptionNtd: 189629, savingsNtd: 250549 });
  });

  it('可支配所得減消費支出不等於儲蓄、少一種分組都丟錯', () => {
    expect(() => parseHouseholdFinance({ ...files, savings: files.consumption }, 'family_type')).toThrow('不等於儲蓄');
    expect(() => parseHouseholdFinance({ ...files, savings: files.savings.replace('單親家庭-元', '隔代家庭-元') }, 'family_type')).toThrow('單親家庭');
    expect(() => parseHouseholdFinance(files, 'income_quintile')).toThrow('最低所得組');
  });

  it('消費結構各類要加到 100%', () => {
    const shareHeader = '"年","合計-百分比","食品飲料及菸草-百分比","衣著鞋襪類-百分比","住宅服務水電瓦斯及其他燃料-百分比","家具設備及家務維護-百分比","醫療保健-百分比","交通及資通訊-百分比","休閒、運動、文化及教育-百分比","餐廳及住宿-百分比","保險及金融服務-百分比","其他-百分比"';
    const row = '"2025","100","15.36","2.57","24.09","2.81","14.08","11.39","6.63","14.19","4.52","4.35"';
    expect(parseHouseholdSpendingShare(`${shareHeader}\n${row}`)[4]).toEqual({ year: 2025, spendingCategory: 'health', sharePercent: 14.08 });
    expect(() => parseHouseholdSpendingShare(`${shareHeader}\n${row.replace('14.08', '41.08')}`)).toThrow('各類加起來');
  });
});

describe('醫療費用', () => {
  it('自付差額：縣市碼換成名稱和字母代碼，沒看過的縣市丟錯', () => {
    const header = '就醫院所縣市別,特約類別,醫事機構代碼,醫事機構名稱,醫事機構簡稱,自付差額品項類別,自付差額品項功能分類,中文名稱,英文名稱,品項代碼,許可證字號,健保給付點數,特約院所收費,分區業務組,說明';
    const row = '64000,4,3507350659,進明眼科診所,進明眼科診,特殊功能人工水晶體,特殊人工水晶體(單焦點),"“嬌生""添視明""水晶體",TECNIS,FALSNT2ZCUJJ,衛部醫器輸字第034241號,2744,42256,5,對應健保全額給付品項代碼';
    expect(parseHospitalSelfPayDevicePrice(`${header}\n${row}`)[0]).toEqual({
      hospitalCode: '3507350659',
      itemCode: 'FALSNT2ZCUJJ',
      hospitalName: '進明眼科診所',
      hospitalLevel: 'clinic',
      countyCode: 'E',
      countyName: '高雄市',
      deviceCategory: '特殊功能人工水晶體',
      deviceFunction: '特殊人工水晶體(單焦點)',
      itemName: '“嬌生"添視明"水晶體',
      permitNumber: '衛部醫器輸字第034241號',
      nhiPoints: 2744,
      hospitalChargeNtd: 42256,
    });
    expect(() => parseHospitalSelfPayDevicePrice(`${header}\n${row.replace('64000', '99999')}`)).toThrow('99999');
  });

  it('支付標準：29101231 是沒有結束日', () => {
    const header = '診療項目代碼,健保支付點數,生效起日,生效迄日,英文項目名稱,中文項目名稱,備註';
    const points = parseNhiMedicalServiceFee(`${header}\n00101B,286,20210301,20261231,,一般門診診察費,"1.甲,乙"\n68023B,44014,20181201,29101231,CABG - one vessel,冠狀動脈繞道手術 － 一條血管,`);
    expect(points).toEqual([
      { serviceCode: '00101B', effectiveFrom: new Date('2021-03-01'), effectiveTo: new Date('2026-12-31'), serviceName: '一般門診診察費', serviceNameEn: null, points: 286, notes: '1.甲,乙' },
      { serviceCode: '68023B', effectiveFrom: new Date('2018-12-01'), effectiveTo: null, serviceName: '冠狀動脈繞道手術 － 一條血管', serviceNameEn: 'CABG - one vessel', points: 44014, notes: null },
    ]);
  });
});
