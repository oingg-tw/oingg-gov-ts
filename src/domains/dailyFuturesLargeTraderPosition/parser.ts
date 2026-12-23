import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber, parseYmdDate } from '@/shared/parseSourceValue';

export interface DailyFuturesLargeTraderPositionPoint {
  tradeDate: Date;
  contractCode: string;
  contractName: string;
  expiryCode: string; // YYYYMM；666666 是週契約合計，999912 是所有契約合計
  traderType: 'all' | 'specific_institution'; // 特定法人是大額交易人裡的一部分
  top5LongContracts: number | null;
  top5ShortContracts: number | null;
  top10LongContracts: number | null;
  top10ShortContracts: number | null;
  totalOpenInterestContracts: number | null;
}

const HEADER =
  '日期,契約,商品名稱(契約名稱),到期月份(週別),交易人類別,前五大交易人買方數量,前五大交易人賣方數量,前十大交易人買方數量,前十大交易人賣方數量,全市場未沖銷部位數';
const EXPIRY_CODE = /^(666666|999912|20\d{2}(0[1-9]|1[0-2]))$/; // view 照這三種拆成 expiry_scope、expiry_month
const TRADER_TYPES: Record<string, DailyFuturesLargeTraderPositionPoint['traderType']> = { '0': 'all', '1': 'specific_institution' };

// 2026-12-23 用真實檔案跟期交所網頁對過臺股期貨：類別 0 是網頁的「交易人合計」，1 是括號裡的「特定法人合計」；666666 是「週契約」，
// 999912 是「所有契約」。網頁備註寫「-」表示當天收盤後沒有週契約，存 null。
export const parseDailyFuturesLargeTraderPosition = (csv: string): DailyFuturesLargeTraderPositionPoint[] => {
  const [head, ...rows] = parseCsv(csv);
  if (head?.join(',') !== HEADER) throw new Error('期交所期貨大額交易人的表頭欄位跟預期不符，格式可能已變更。');
  return rows.map((r) => {
    const label = `期貨大額交易人 ${r.slice(0, 5).join(' ')}`;
    const [date, contractCode, contractName, expiryCode = '', trader = ''] = r;
    const traderType = TRADER_TYPES[trader];
    const tradeDate = parseYmdDate(date, label);
    if (!traderType || !tradeDate || !contractCode || !contractName || !EXPIRY_CODE.test(expiryCode)) {
      throw new Error(`${label}：沒看過的交易人類別或到期月份，或缺日期、契約，來源格式可能已變更。`);
    }
    const n = (i: number) => parseSourceNumber(r[i], ['-'], `${label} 第 ${i + 1} 欄`);
    return {
      tradeDate,
      contractCode,
      contractName,
      expiryCode,
      traderType,
      top5LongContracts: n(5),
      top5ShortContracts: n(6),
      top10LongContracts: n(7),
      top10ShortContracts: n(8),
      totalOpenInterestContracts: n(9),
    };
  });
};
