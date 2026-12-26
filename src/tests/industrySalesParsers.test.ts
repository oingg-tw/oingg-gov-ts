import { describe, it, expect } from 'vitest';
import { parseBusinessSales } from '@/domains/bimonthlyBusinessSales/parser';
import { parseMonthlyEinvoiceSales } from '@/domains/monthlyEinvoiceSales/parser';
import { parseMonthlyWholesaleRetailFoodSales } from '@/domains/monthlyWholesaleRetailFoodSales/parser';

// 都是 2026-12-26 真實檔案的列型
describe('parseBusinessSales', () => {
  const file = (...rows: string[]) => ['"項目及地區別","總計/家數","總計/銷售額"', ...rows].join('\r\n');
  const month = (sales: string[] = ['100', '90', '10']) => [
    `"115年 10月/ 總計",50,${sales[0]}`,
    `"115年 10月/ C.製造業",30,${sales[1]}`,
    `"115年 10月/ G.批發及零售業",20,${sales[2]}`,
  ];
  it('reads every level and skips yearly rows', () => {
    const points = parseBusinessSales(file('"115年 (1~10月)/ 總計",50,999', '"114年/ 總計",50,999', ...month(), '"115年 10月/ 45-46批發業",9,5', '"115年 10月/ 261半導體製造業",423,-7'), 9);
    expect(points.map((p) => [p.taxIndustryLevel, p.taxIndustryCode, p.taxIndustryName])).toEqual([
      ['total', 'total', '總計'],
      ['section', 'C', '製造業'],
      ['section', 'G', '批發及零售業'],
      ['division', '45-46', '批發業'],
      ['group', '261', '半導體製造業'],
    ]);
    expect(points[4]).toMatchObject({ year: 2026, month: 10, classificationVersion: 9, businessCount: 423, salesAmountThousandNtd: -7, isSuppressed: false });
  });
  it('keeps undisclosed sales apart from no sales', () => {
    const points = parseBusinessSales(file(...month(), '"115年 10月/ 852小學教育",3,(D)', '"115年 10月/ 840國際組織及外國機構",－,－'), 9);
    expect(points[3]).toMatchObject({ businessCount: 3, salesAmountThousandNtd: null, isSuppressed: true });
    expect(points[4]).toMatchObject({ businessCount: 0, salesAmountThousandNtd: 0, isSuppressed: false });
  });
  it('rejects sections that do not add up, unknown industries and rows', () => {
    expect(() => parseBusinessSales(file(...month(['200', '90', '10'])), 9)).toThrow('各大類加總不等於總計');
    expect(() => parseBusinessSales(file(...month(), '"115年 10月/ 半導體製造業",1,1'), 9)).toThrow('看不懂的行業');
    expect(() => parseBusinessSales(file('"115年 第3季/ 總計",1,1'), 9)).toThrow('看不懂');
    expect(() => parseBusinessSales('"項目及地區別","總計/銷售額","總計/家數"\n', 9)).toThrow('表頭');
  });
});

describe('parseMonthlyEinvoiceSales', () => {
  const HEADER = '發票年月,縣市,縣市代號,行業別,載具類別,電子發票張數,電子發票金額';
  it('reads a row and keeps a blank industry visible', () => {
    expect(parseMonthlyEinvoiceSales(`${HEADER}\n202506,基隆市,C,食品及飼品製造業,使用載具,6074,1140123\n202506,基隆市,C,,無載具,1,2`)).toEqual([
      { year: 2025, month: 6, countyCode: 'C', countyName: '基隆市', einvoiceIndustryName: '食品及飼品製造業', usesCarrier: true, invoiceCount: 6074, invoiceAmountNtd: 1140123 },
      { year: 2025, month: 6, countyCode: 'C', countyName: '基隆市', einvoiceIndustryName: '（來源空白）', usesCarrier: false, invoiceCount: 1, invoiceAmountNtd: 2 },
    ]);
  });
  it('rejects unknown carrier types, months and values', () => {
    expect(() => parseMonthlyEinvoiceSales(`${HEADER}\n202506,基隆市,C,零售業,會員卡,1,2`)).toThrow('載具類別');
    expect(() => parseMonthlyEinvoiceSales(`${HEADER}\n11506,基隆市,C,零售業,無載具,1,2`)).toThrow('年月');
    expect(() => parseMonthlyEinvoiceSales(`${HEADER}\n202506,基隆市,C,零售業,無載具,-,2`)).toThrow('無法解析的數字');
  });
});

describe('parseMonthlyWholesaleRetailFoodSales', () => {
  const HEADER = '統計項目,行業代碼,行業別,資料期(民國年),統計值(金額),計量單位';
  it('reads combined and detailed industry codes', () => {
    const points = parseMonthlyWholesaleRetailFoodSales(`${HEADER}\n營業額,45_46,批發業,08801,448531415,千元\n營業額,4711,百貨公司業,11511,1,千元`);
    expect(points[0]).toEqual({ year: 1999, month: 1, standardIndustryCode: '45_46', standardIndustryName: '批發業', salesAmountThousandNtd: 448531415 });
    expect(points[1]).toMatchObject({ year: 2026, month: 11, standardIndustryCode: '4711' });
  });
  it('rejects a changed unit, item or code', () => {
    expect(() => parseMonthlyWholesaleRetailFoodSales(`${HEADER}\n營業額,56,餐飲業,11511,1,百萬元`)).toThrow('單位');
    expect(() => parseMonthlyWholesaleRetailFoodSales(`${HEADER}\n營業額指數,56,餐飲業,11511,1,千元`)).toThrow('項目');
    expect(() => parseMonthlyWholesaleRetailFoodSales(`${HEADER}\n營業額,G,餐飲業,11511,1,千元`)).toThrow('行業代碼');
  });
});
