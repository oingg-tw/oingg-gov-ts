import { readFileSync } from 'node:fs';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { parseBankPrepaymentPenalty } from '@/domains/bankPrepaymentPenalty/parser';

const HEADER = '序號,銀行,房貸,車貸,信貸,資料更新年,資料更新月,資料更新日';
const row = (name: string, mortgage: string, personal = '未收取') => `1,${name},"${mortgage}",未承作,${personal},2025,09,30`;
const filler = Array.from({ length: 20 }, (_, i) => row(`測試${i}`, '未收取'));
const file = (...rows: string[]) => [HEADER, ...rows, ...filler, ''].join('\r\n');
const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
beforeEach(() => warn.mockClear());

describe('parseBankPrepaymentPenalty', () => {
  it('reads quoted multi-line terms as they are', () => {
    const [first] = parseBankPrepaymentPenalty(file(row('臺灣銀行', '1.第一年,1%。\r\n2.稱""違約金""。')));
    expect(first).toEqual({
      bankName: '臺灣銀行',
      mortgagePenaltyTerms: '1.第一年,1%。\n2.稱"違約金"。',
      autoLoanPenaltyTerms: '未承作',
      personalLoanPenaltyTerms: '未收取',
      dataDate: new Date('2025-09-30'),
    });
    expect(warn).not.toHaveBeenCalled();
  });

  // 2025-09-30 版的真實情況：中國信託的第二、三行蓋掉了下面兩列
  it('nulls the cells overwritten by the lines of a bank above', () => {
    const points = parseBankPrepaymentPenalty(
      file(row('中國信託銀行', '1.一般利率，無須支付\r\n違約金。\r\n2.優惠利率，計付違約金。'), row('國泰世華銀行', '違約金。'), row('台新銀行', '2.優惠利率，計付違約金。'))
    );
    expect(points.slice(0, 4).map((p) => p.mortgagePenaltyTerms)).toEqual(['1.一般利率，無須支付\n違約金。\n2.優惠利率，計付違約金。', null, null, '未收取']);
    expect(points[1]).toMatchObject({ autoLoanPenaltyTerms: '未承作', personalLoanPenaltyTerms: '未收取' });
    expect(warn).toHaveBeenCalledTimes(2);
  });

  // 換新版的檔時這裡會先擋：讀不了，或又有哪幾家被別家的文字蓋掉
  it('reads the bundled source file', () => {
    const points = parseBankPrepaymentPenalty(readFileSync('data/banking11828.csv', 'utf8').replace(/^\uFEFF/, ''));
    expect(points).toHaveLength(37);
    expect(points.filter((p) => p.mortgagePenaltyTerms === null).map((p) => p.bankName)).toEqual(['國泰世華銀行', '台新銀行']);
    expect(points.filter((p) => p.autoLoanPenaltyTerms === null || p.personalLoanPenaltyTerms === null)).toEqual([]);
  });

  it.each([
    ['changed header', file().replace('序號', '編號'), /表頭/],
    ['an empty cell', file(row('臺灣銀行', '')), /空格子/],
    ['a ROC year', file(row('臺灣銀行', '未收取').replace('2025', '114')), /無法解析的日期/],
    ['a partial file', [HEADER, row('臺灣銀行', '未收取')].join('\n'), /檔案可能不完整/],
  ])('throws on %s', (_, csv, message) => {
    expect(() => parseBankPrepaymentPenalty(csv)).toThrow(message);
  });
});
