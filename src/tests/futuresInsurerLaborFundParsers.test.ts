import { describe, it, expect } from 'vitest';
import { parseDailyFuturesInstitutionalPosition } from '@/domains/dailyFuturesInstitutionalPosition/parser';
import { parseDailyFuturesLargeTraderPosition } from '@/domains/dailyFuturesLargeTraderPosition/parser';
import { parseDailyTaiexOptionPutCallRatio } from '@/domains/dailyTaiexOptionPutCallRatio/parser';
import { parseMonthlyLaborFundSectorWeight } from '@/domains/monthlyLaborFundSectorWeight/parser';
import { parseMonthlyLaborPensionFundReturn } from '@/domains/monthlyLaborPensionFundReturn/parser';
import { parseQuarterlyInsurerDispute } from '@/domains/quarterlyInsurerDispute/parser';

// 都是 2026-12-23 真實檔案的列
const tradeDate = new Date('2026-12-22T00:00:00Z');

describe('parseDailyFuturesInstitutionalPosition', () => {
  const HEADER =
    '日期,商品名稱,身份別,多方交易口數,多方交易契約金額(千元),空方交易口數,空方交易契約金額(千元),多空交易口數淨額,多空交易契約金額淨額(千元),多方未平倉口數,多方未平倉契約金額(千元),空方未平倉口數,空方未平倉契約金額(千元),多空未平倉口數淨額,多空未平倉契約金額淨額(千元)';
  const row = '20261222,臺股期貨,投信,474,3688739,2606,20248720,-2132,-16559981,103623,806725780,3369,26228339,100254,780497441';
  it('keeps long and short sides and drops the net columns', () => {
    expect(parseDailyFuturesInstitutionalPosition(`${HEADER}\r\n${row}\r\n`)).toEqual([
      {
        tradeDate,
        productName: '臺股期貨',
        investorType: 'investment_trust',
        longTradeContracts: 474,
        longTradeAmountThousandNtd: 3688739,
        shortTradeContracts: 2606,
        shortTradeAmountThousandNtd: 20248720,
        longOpenInterestContracts: 103623,
        longOpenInterestAmountThousandNtd: 806725780,
        shortOpenInterestContracts: 3369,
        shortOpenInterestAmountThousandNtd: 26228339,
      },
    ]);
  });
  it('rejects an unknown investor type and changed headers', () => {
    expect(() => parseDailyFuturesInstitutionalPosition(`${HEADER}\n${row.replace('投信', '散戶')}`)).toThrow('身份別');
    expect(() => parseDailyFuturesInstitutionalPosition(`${HEADER.replace('多方交易口數', '口數')}\n${row}`)).toThrow('表頭');
  });
});

describe('parseDailyFuturesLargeTraderPosition', () => {
  const HEADER = '日期,契約,商品名稱(契約名稱),到期月份(週別),交易人類別,前五大交易人買方數量,前五大交易人賣方數量,前十大交易人買方數量,前十大交易人賣方數量,全市場未沖銷部位數';
  const parse = (row: string) => parseDailyFuturesLargeTraderPosition(`${HEADER}\n${row}`);
  it('maps the trader type and keeps the total codes as text', () => {
    expect(parse('20261222,TX,臺股期貨(TX+MTX/4),999912,1,93730,64173,98664,89792,132810')).toEqual([
      {
        tradeDate,
        contractCode: 'TX',
        contractName: '臺股期貨(TX+MTX/4)',
        expiryCode: '999912',
        traderType: 'specific_institution',
        top5LongContracts: 93730,
        top5ShortContracts: 64173,
        top10LongContracts: 98664,
        top10ShortContracts: 89792,
        totalOpenInterestContracts: 132810,
      },
    ]);
  });
  it('reads "-" (no weekly contract that day) as null and rejects unknown codes', () => {
    expect(parse('20261222,TX,臺股期貨(TX+MTX/4),666666,0,-,-,-,-,-')[0]).toMatchObject({ traderType: 'all', top5LongContracts: null, totalOpenInterestContracts: null });
    expect(() => parse('20261222,TX,臺股期貨(TX+MTX/4),999912,2,1,1,1,1,1')).toThrow('交易人類別');
    expect(() => parse('20261222,TX,臺股期貨(TX+MTX/4),202713,0,1,1,1,1,1')).toThrow('到期月份');
  });
});

describe('parseDailyTaiexOptionPutCallRatio', () => {
  it('reads puts before calls', () => {
    const csv = '日期,賣權成交量,買權成交量,買賣權成交量比率%,賣權未平倉量,買權未平倉量,買賣權未平倉量比率%\r\n20261222,140150,164564,85.16,74973,122204,61.35\r\n';
    expect(parseDailyTaiexOptionPutCallRatio(csv)).toEqual([
      {
        tradeDate,
        putVolumeContracts: 140150,
        callVolumeContracts: 164564,
        putCallVolumeRatioPercent: 85.16,
        putOpenInterestContracts: 74973,
        callOpenInterestContracts: 122204,
        putCallOpenInterestRatioPercent: 61.35,
      },
    ]);
  });
});

describe('parseQuarterlyInsurerDispute', () => {
  const file = (count: string, rate: string, row: string) => `日期(起),日期(迄),爭議對象,${count},簽單契約總件(人)數(註1),${rate}(萬分比)(註2)\r\n${row}\r\n`;
  const complaints = (row: string) => file('申訴件數', '申訴率', row);
  const cases = (row: string) => file('申請評議件數', '申請評議比率', row);
  const name = '宏泰人壽保險股份有限公司';
  it('joins the complaint and ombudsman files', () => {
    expect(
      parseQuarterlyInsurerDispute('life', complaints(`20260701,20260930,${name},108,2180537,0.49529084`), cases(`20260701,20260930,${name},105,2180537,0.48153276`))
    ).toEqual([
      {
        year: 2026,
        quarter: 3,
        insurerName: name,
        insuranceType: 'life',
        contractCount: 2180537,
        complaintCount: 108,
        complaintRatePer10k: 0.49529084,
        ombudsmanCaseCount: 105,
        ombudsmanCaseRatePer10k: 0.48153276,
      },
    ]);
  });
  it('rejects cumulative periods and files from different quarters', () => {
    const ok = `20260701,20260930,${name},108,2180537,0.4`;
    expect(() => parseQuarterlyInsurerDispute('life', complaints(`20260101,20260930,${name},108,2180537,0.4`), cases(ok))).toThrow('一整季');
    expect(() => parseQuarterlyInsurerDispute('life', complaints(ok), cases(`20260401,20260630,${name},108,2180537,0.4`))).toThrow('對不起來');
  });
});

describe('labor funds', () => {
  const RETURN_HEADER = '年月別,最近月份收益率,公告日期,備註,說明';
  it('reads the two-digit year and the announced date', () => {
    expect(parseMonthlyLaborPensionFundReturn(`${RETURN_HEADER}\r\n26-Oct,27.3564,2026/12/1,,\r\n25-Jun,-1.3971,2025/8/1,,\r\n`)).toEqual([
      { year: 2026, month: 10, ytdReturnRatePercent: 27.3564, announcementDate: new Date('2026-12-01T00:00:00Z') },
      { year: 2025, month: 6, ytdReturnRatePercent: -1.3971, announcementDate: new Date('2025-08-01T00:00:00Z') },
    ]);
  });
  it('rejects a period that does not fit its announced date', () => {
    expect(() => parseMonthlyLaborPensionFundReturn(`${RETURN_HEADER}\n10-Oct,27.3564,2026/12/1,,`)).toThrow('公告日');
    expect(() => parseMonthlyLaborPensionFundReturn(`${RETURN_HEADER}\n2026-10,27.3564,2026/12/1,,`)).toThrow('年月');
  });
  it('puts the new fund and the old fund in the right columns', () => {
    expect(parseMonthlyLaborFundSectorWeight('年月,投資類別,舊制勞工退休基金（百分比）,新制勞工退休基金（百分比）,備註\r\n2026-10,建材營造 ,0.00,0.02,\r\n')).toEqual([
      { year: 2026, month: 10, category: '建材營造', laborPensionFundWeightPercent: 0.02, laborRetirementFundWeightPercent: 0 },
    ]);
  });
});
