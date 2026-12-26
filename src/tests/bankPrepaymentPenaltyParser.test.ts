import { readFileSync } from 'node:fs';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MORTGAGE_PLANS, structureMortgageTerms } from '@/domains/bankPrepaymentPenalty/mortgageTiers';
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

describe('structureMortgageTerms', () => {
  const points = parseBankPrepaymentPenalty(readFileSync('data/banking11828.csv', 'utf8').replace(/^\uFEFF/, ''));

  // 換新版的檔時這裡會先擋：哪一家的原文改了就要重讀那一家
  it('has every rate of the bundled source file, in the order written', () => {
    const { tiers } = structureMortgageTerms(points);
    for (const { bankName, mortgagePenaltyTerms } of points) {
      const rows = tiers.filter((t) => t.bankName === bankName && t.penaltyTrigger !== 'none');
      if (rows.length === 0) continue;
      const written = [...mortgagePenaltyTerms!.matchAll(/([\d.]+)\s*[%％]/g)].map((m) => Number(m[1]));
      if (bankName === '元大銀行') rows.sort((x, y) => x.fromMonth - y.fromMonth); // 原文逐年寫，一年裡先全部、再部分
      if (bankName === '台灣新光銀行') written.push(...written); // 兩種方案共用一組比率
      expect([bankName, ...rows.map((t) => t.penaltyRatePct)]).toEqual([bankName, ...written]);
    }
    expect(tiers.filter((t) => t.penaltyTrigger === 'none').map((t) => t.bankName)).toEqual(['中國信託銀行']);
  });

  it('says why a bank has no tiers, and only then', () => {
    const { banks, tiers } = structureMortgageTerms(points);
    expect(Object.fromEntries(banks.filter((b) => b.mortgageTierMissingReason !== null).map((b) => [b.bankName, b.mortgageTierMissingReason]))).toEqual({
      國泰世華銀行: 'source_error',
      台新銀行: 'source_error',
      連線商業銀行: 'not_offered',
      樂天銀行: 'not_offered',
      星展銀行: 'not_a_rate',
      遠東銀行: 'rate_missing',
      安泰銀行: 'period_missing',
    });
    expect(new Set(tiers.map((t) => t.bankName))).toEqual(new Set(banks.filter((b) => b.mortgageTierMissingReason === null).map((b) => b.bankName)));
  });

  it('covers the months of each plan without gaps or overlaps', () => {
    const { tiers } = structureMortgageTerms(points);
    const seriesOf = (t: (typeof tiers)[number]) => [t.bankName, t.planOrdinal, t.penaltyTrigger].join();
    for (const series of new Set(tiers.map(seriesOf))) {
      const rows = tiers.filter((t) => seriesOf(t) === series);
      expect([series, ...rows.map((t) => t.fromMonth)]).toEqual([series, 1, ...rows.slice(0, -1).map((t) => t.toMonth! + 1)]);
    }
  });

  it('keeps full and partial repayment under one plan', () => {
    const yuanta = structureMortgageTerms(points).tiers.filter((t) => t.bankName === '元大銀行');
    expect(yuanta.map((t) => [t.planOrdinal, t.penaltyTrigger, t.penaltyRatePct])).toEqual([
      [1, 'full_repayment', 1.5],
      [1, 'full_repayment', 1.25],
      [1, 'full_repayment', 1],
      [1, 'partial_repayment', 1],
      [1, 'partial_repayment', 0.75],
      [1, 'partial_repayment', 0.5],
    ]);
  });

  it('throws when the terms of a bank changed or a bank is new', () => {
    const [first] = points;
    expect(() => structureMortgageTerms([{ ...first!, mortgagePenaltyTerms: '第一年2%' }])).toThrow(/臺灣銀行/);
    expect(() => structureMortgageTerms([{ ...first!, bankName: '新的銀行' }])).toThrow(/新的銀行/);
    expect(Object.keys(MORTGAGE_PLANS)).toHaveLength(35);
  });
});
