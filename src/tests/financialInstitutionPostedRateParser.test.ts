import { describe, it, expect } from 'vitest';
import { parseFinancialInstitutionPostedRate } from '@/domains/financialInstitutionPostedRate/parser';

const HEADER =
  '0資料日期,1金融機構代號,2金融機構名稱,3牌告利率項目,4牌告利率名稱,5存期起日,6存期迄日,7存期中文,8額度代碼,9額度代碼中文,10生效日期,11生效時間,12固定利率(2位整數/3位小數),13機動利率(2位整數/3位小數)';
// 真實檔案的列（2026-12-21），後面補到最少家數
const filler = Array.from({ length: 60 }, (_, i) => `1151221,${9000000 + i},測試銀行,62,基準利率,00000,00000,　　　,00000,一般,1130510,0000,00000,03244`);
const file = (...rows: string[]) => [HEADER, ...rows, ...filler, ''].join('\r\n');
const TIME_DEPOSIT = '1151221,0040000,臺灣銀行　　　　　　　　　　　　,30,定期存款　　　　　　,00360,00719,１年　　　　,00005,5佰萬　　　,1151222,0000,00895,00890';

describe('parseFinancialInstitutionPostedRate', () => {
  it('reads codes, terms, tiers, ROC dates and implied decimals', () => {
    const { dataDate, points } = parseFinancialInstitutionPostedRate(file(TIME_DEPOSIT));
    expect(dataDate).toEqual(new Date('2026-12-21'));
    expect(points[0]).toEqual({
      institutionCode: '0040000',
      institutionName: '臺灣銀行',
      rateItemCode: '30',
      rateItemName: '定期存款',
      termFromDays: 360,
      termToDays: 719,
      termName: '1年',
      amountTierMillionNtd: 5,
      effectiveDate: new Date('2026-12-22'),
      fixedRatePct: 0.895,
      floatingRatePct: 0.89,
    });
    expect(points[1]).toMatchObject({ termName: null, fixedRatePct: null, floatingRatePct: 3.244 });
  });

  it('reads the values some banks report with their own decimal point', () => {
    const { points } = parseFinancialInstitutionPostedRate(
      file(
        '1151221,1020000,華泰商業銀行,61,指數房貸之指標利率,00000,00000,,00000,一般,1130418,0900,00000,1716.',
        '1151221,0300000,美商道富銀行,10,活期存款,00000,00000,,00000,一般,1130710,0001,00000,000.1'
      )
    );
    expect(points.slice(0, 2).map((p) => p.floatingRatePct)).toEqual([1.716, 0.0001]);
  });

  it.each([
    ['changed header', file(TIME_DEPOSIT).replace('0資料日期', '資料日期'), /表頭/],
    ['missing column', file(TIME_DEPOSIT.replace(',0000,', ',')), /13 欄/],
    ['unreadable rate', file(TIME_DEPOSIT.replace('00895', '0.895%')), /無法解析的利率/],
    ['impossible date', file(TIME_DEPOSIT.replace('1151222', '1151322')), /無法解析的日期/],
    ['term without a name', file(TIME_DEPOSIT.replace('１年', '')), /存期或額度/],
    ['two data dates', file(TIME_DEPOSIT.replace('1151221', '1151220')), /資料日期有 2 個/],
    ['partial file', [HEADER, TIME_DEPOSIT].join('\r\n'), /檔案可能不完整/],
  ])('throws on %s', (_, csv, message) => {
    expect(() => parseFinancialInstitutionPostedRate(csv)).toThrow(message);
  });
});
