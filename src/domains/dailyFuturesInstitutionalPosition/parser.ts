import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber, parseYmdDate } from '@/shared/parseSourceValue';

export interface DailyFuturesInstitutionalPositionPoint {
  tradeDate: Date;
  productName: string; // 來源沒有商品代碼
  investorType: 'dealer' | 'investment_trust' | 'foreign_and_mainland';
  longTradeContracts: number;
  longTradeAmountThousandNtd: number;
  shortTradeContracts: number;
  shortTradeAmountThousandNtd: number;
  longOpenInterestContracts: number;
  longOpenInterestAmountThousandNtd: number;
  shortOpenInterestContracts: number;
  shortOpenInterestAmountThousandNtd: number;
}

const HEADER =
  '日期,商品名稱,身份別,多方交易口數,多方交易契約金額(千元),空方交易口數,空方交易契約金額(千元),多空交易口數淨額,多空交易契約金額淨額(千元),多方未平倉口數,多方未平倉契約金額(千元),空方未平倉口數,空方未平倉契約金額(千元),多空未平倉口數淨額,多空未平倉契約金額淨額(千元)';
const INVESTOR_TYPES: Record<string, DailyFuturesInstitutionalPositionPoint['investorType']> = {
  自營商: 'dealer',
  投信: 'investment_trust',
  外資及陸資: 'foreign_and_mainland',
};

// 2026-12-23 用真實檔案核對過：一個商品三列（三種身份別），整檔同一天。四個淨額欄是多減空，不收。
export const parseDailyFuturesInstitutionalPosition = (csv: string): DailyFuturesInstitutionalPositionPoint[] => {
  const [head, ...rows] = parseCsv(csv);
  if (head?.join(',') !== HEADER) throw new Error('期交所三大法人（各期貨契約）的表頭欄位跟預期不符，格式可能已變更。');
  return rows.map((r) => {
    const label = `期貨三大法人 ${r.slice(0, 3).join(' ')}`;
    const investorType = INVESTOR_TYPES[r[2] ?? ''];
    const tradeDate = parseYmdDate(r[0], label);
    if (!investorType || !tradeDate || !r[1]) throw new Error(`${label}：沒看過的身份別，或缺日期、商品名稱，來源格式可能已變更。`);
    const n = (i: number) => parseSourceNumber(r[i], [], `${label} 第 ${i + 1} 欄`)!;
    return {
      tradeDate,
      productName: r[1],
      investorType,
      longTradeContracts: n(3),
      longTradeAmountThousandNtd: n(4),
      shortTradeContracts: n(5),
      shortTradeAmountThousandNtd: n(6),
      longOpenInterestContracts: n(9),
      longOpenInterestAmountThousandNtd: n(10),
      shortOpenInterestContracts: n(11),
      shortOpenInterestAmountThousandNtd: n(12),
    };
  });
};
