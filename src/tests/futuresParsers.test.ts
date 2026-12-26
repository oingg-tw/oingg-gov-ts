import { describe, it, expect } from 'vitest';
import { parseDailyFuturesInstitutionalPosition } from '@/domains/dailyFuturesInstitutionalPosition/parser';
import { parseDailyFuturesLargeTraderPosition } from '@/domains/dailyFuturesLargeTraderPosition/parser';
import { parseDailyTaiexOptionPutCallRatio } from '@/domains/dailyTaiexOptionPutCallRatio/parser';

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
