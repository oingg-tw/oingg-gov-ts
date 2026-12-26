import { describe, it, expect } from 'vitest';
import { parseMonthlyBuildingPermit } from '@/domains/monthlyBuildingPermit/parser';
import { parseMonthlyBuildingSaleRegistration } from '@/domains/monthlyBuildingSaleRegistration/parser';
import { parseMonthlyConstructionCostIndex } from '@/domains/monthlyConstructionCostIndex/parser';
import { parseMonthlyFiveMajorBankNewLoan } from '@/domains/monthlyFiveMajorBankNewLoan/parser';

describe('parseMonthlyBuildingPermit', () => {
  const uses = ['公共集會類(A類)', '商業類(B類)', '工業、倉儲類(C類)', '休閒、文教類(D類)', '宗教、殯葬類(E類)', '衛生、福利、更生類(F類)', '辦公、服務類(G類)', '住宿類(H類)/宿舍安養', '住宿類(H類)/住宅', '危險物品類(I類)', '其他(含農業設施)'];
  const line = (cells: string[]) => cells.map((c) => (/^(\d+|-)$/.test(c) ? c : `"${c}"`)).join(',');
  const HEADER = line(['建造執照統計', ...['件數(件)', '總樓地板面積(平方公尺)', '工程造價(千元)'].flatMap((m) => [m, ...uses])]);
  // 只有住宅、其他兩種用途有值
  const row = (label: string, [n, a, c]: string[], [n1, a1, c1]: string[], [n2, a2, c2]: string[]) => {
    const block = (total: string, home: string, other: string) => [total, ...Array<string>(8).fill('-'), home, '-', other];
    return line([label, ...block(n!, n1!, n2!), ...block(a!, a1!, a2!), ...block(c!, c1!, c2!)]);
  };
  const file = (...rows: string[]) => [HEADER, ...rows].join('\r\n');
  const year = row('115年 (1~1月)/ 區域別總計', ['3', '300', '900'], ['2', '200', '600'], ['1', '100', '300']);
  const national = row('115年 1月/ 區域別總計', ['3', '300', '900'], ['2', '200', '600'], ['1', '100', '300']);
  const taipei = row('115年 1月/ 臺北市', ['2', '200', '600'], ['2', '200', '600'], ['-', '-', '-']);
  const parks = row('115年 1月/ 國家公園管理處', ['1', '100', '300'], ['-', '-', '-'], ['1', '100', '300']);

  it('drops the national and yearly rows and reads "-" as zero', () => {
    const points = parseMonthlyBuildingPermit(file(year, national, taipei, parks), 'construction');
    expect(points).toHaveLength(22);
    const base = { year: 2026, month: 1, permitType: 'construction', countyName: '臺北市' };
    expect(points).toContainEqual({ ...base, buildingUse: 'residential', permitCount: 2, floorAreaSqm: 200, constructionCostThousandNtd: 600 });
    expect(points).toContainEqual({ ...base, buildingUse: 'other', permitCount: 0, floorAreaSqm: 0, constructionCostThousandNtd: 0 });
  });
  it('keeps a missing cost as null when permits were issued', () => {
    // 2006 年的「其他」就是這樣：合計有造價，這一格沒有，全國那列也沒有
    const nationalNoCost = row('115年 1月/ 區域別總計', ['3', '300', '900'], ['2', '200', '600'], ['1', '100', '-']);
    const noCost = row('115年 1月/ 國家公園管理處', ['1', '100', '300'], ['-', '-', '-'], ['1', '100', '-']);
    expect(parseMonthlyBuildingPermit(file(nationalNoCost, taipei, noCost), 'construction').at(-1)).toMatchObject({ buildingUse: 'other', permitCount: 1, constructionCostThousandNtd: null });
  });
  it('drops months the source lists before publishing them', () => {
    const empty = (label: string) => row(label, ['-', '-', '-'], ['-', '-', '-'], ['-', '-', '-']);
    const points = parseMonthlyBuildingPermit(file(national, taipei, parks, empty('115年 2月/ 區域別總計'), empty('115年 2月/ 臺北市')), 'construction');
    expect(new Set(points.map((p) => p.month))).toEqual(new Set([1]));
  });
  it('rejects totals that do not add up, half-empty cells and the wrong file', () => {
    expect(() => parseMonthlyBuildingPermit(file(national, taipei), 'construction')).toThrow('各縣市加起來不等於全國合計');
    expect(() => parseMonthlyBuildingPermit(file(national, row('115年 1月/ 臺北市', ['3', '300', '900'], ['2', '200', '600'], ['-', '-', '-'])), 'construction')).toThrow('各用途的件數(件)加起來不等於合計');
    expect(() => parseMonthlyBuildingPermit(file(national, row('115年 1月/ 臺北市', ['3', '300', '900'], ['3', '-', '900'], ['-', '-', '-'])), 'construction')).toThrow('只有一個有值');
    expect(() => parseMonthlyBuildingPermit(file(national), 'occupancy')).toThrow('表頭');
    expect(() => parseMonthlyBuildingPermit(file(national.replace('115年 1月', '115年 第1季')), 'construction')).toThrow('看不懂');
  });
});

describe('parseMonthlyBuildingSaleRegistration', () => {
  const file = (...rows: string[]) => ['"建物所有權登記","棟數_棟","面積_平方公尺"', ...rows].join('\n');
  it('keeps counties and checks them against the national row', () => {
    const rows = ['"88年/ 區域別總計/ 買賣",5,9.00', '"88年 1月/ 區域別總計/ 買賣",3,0.30', '"88年 1月/ 新北市/ 買賣",2,0.10', '"88年 1月/ 臺北市/ 買賣",1,0.20', '"88年 1月/ 連江縣/ 買賣",-,-'];
    expect(parseMonthlyBuildingSaleRegistration(file(...rows))).toEqual([
      { year: 1999, month: 1, countyName: '新北市', buildingCount: 2, floorAreaSqm: 0.1 },
      { year: 1999, month: 1, countyName: '臺北市', buildingCount: 1, floorAreaSqm: 0.2 },
      { year: 1999, month: 1, countyName: '連江縣', buildingCount: 0, floorAreaSqm: 0 },
    ]);
    expect(() => parseMonthlyBuildingSaleRegistration(file(...rows.slice(0, 3)))).toThrow('不等於全國合計');
    expect(() => parseMonthlyBuildingSaleRegistration(file('"88年 1月/ 新北市/ 拍賣",2,0.10'))).toThrow('不是買賣');
  });
});

describe('parseMonthlyFiveMajorBankNewLoan', () => {
  // 2026-12-23 真實檔案的列
  const HEADER = '"期間","購屋貸款-金額","購屋貸款-利率","資本支出貸款-金額","資本支出貸款-利率","週轉金貸款-金額","週轉金貸款-利率","消費性貸款-金額","消費性貸款-利率","合計-金額","合計-利率"';
  const row = '"2026M10","72789","2.312","114842","2.343","975067","2.236","9342","2.598","1172040","2.254"';
  it('splits each month into loan types', () => {
    const points = parseMonthlyFiveMajorBankNewLoan(`${HEADER}\r\n${row}\r\n`);
    expect(points).toHaveLength(5);
    expect(points[0]).toEqual({ year: 2026, month: 10, loanType: 'mortgage', loanAmountMillionNtd: 72789, averageRatePercent: 2.312 });
    expect(points[4]).toMatchObject({ loanType: 'total', loanAmountMillionNtd: 1172040, averageRatePercent: 2.254 });
  });
  it('rejects changed headers and unreadable values', () => {
    expect(() => parseMonthlyFiveMajorBankNewLoan(`${HEADER.replace('購屋', '房屋')}\n${row}`)).toThrow('表頭');
    expect(() => parseMonthlyFiveMajorBankNewLoan(`${HEADER}\n${row.replace('72789', '-')}`)).toThrow('無法解析');
  });
});

describe('parseMonthlyConstructionCostIndex', () => {
  const obs = (item: string, type: string, value: string) =>
    `<Obs><Item>${item}</Item><TIME_PERIOD>1991M01</TIME_PERIOD><FREQ>M</FREQ><TYPE>${type}</TYPE>\n<Item_VALUE>${value}</Item_VALUE></Obs>`;
  it('strips the numbering and base year and merges the two values', () => {
    const xml = ['100', '110'].map((base) => obs(`(四)金屬製品類(指數基期：民國${base}年=100)`, '原始值', '42.58')).join('') + obs('一.營造工程_材料類(指數基期：民國110年=100)', '年增率(%)', '');
    expect(parseMonthlyConstructionCostIndex(xml)).toEqual([
      { year: 1991, month: 1, itemCode: 'materials_metal', itemName: '金屬製品類', indexValue: 42.58, yoyChangePercent: null },
      { year: 1991, month: 1, itemCode: 'materials', itemName: '營造工程_材料類', indexValue: null, yoyChangePercent: null },
    ]);
  });
  it('rejects an unknown item', () => {
    expect(() => parseMonthlyConstructionCostIndex(obs('(十一)玻璃類(指數基期：民國110年=100)', '原始值', '1'))).toThrow('沒看過的項目');
  });
});
