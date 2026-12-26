import { describe, expect, it } from 'vitest';
import { parseHouseholdFinance, parseHouseholdSpendingShare } from '@/domains/annualHouseholdFinance/parser';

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
