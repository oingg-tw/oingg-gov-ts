import { bankShortName } from '@/shared/bankNames';
import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

// 銀行公會彙整的四個檔，一家一列，大多是人寫的文字。循環利率那一格每家寫法不同，但每一級都是
// 「利率%（戶數、占比%）」，照這個樣子拆；占比加起來不是 100% 就是漏了，丟錯。
const FEE_HEADER =
  '序號,發卡機構名稱,得計入循環信用本金之帳款,各筆帳款起息日,補印帳單手續費,支票付款退票手續費,清(代)償證明手續費,國外交易結匯手續費,掛失手續費,預借現金手續費 ,調閱簽帳單費用,違約金(逾期處理費),溢繳款退還手續費,服務電話,申訴電話,二十四小時掛失電話,總行地址,網址,資料更新年,資料更新月,資料更新日';
const ANNUAL_FEE_HEADER = '序號,發卡機構,年費收取方式（單位：新臺幣元）';
const RATE_HEADER = '序號,銀行名稱,差別利率級數,循環信用利率及差別利率計價方式 (戶數、分布比例),定期檢視頻率,資料年月日';
const INSTALLMENT_HEADER = '序號,發卡機構,分期償還預借現金收費標準,分期償還代墊消費帳款收費標準,分期償還代墊帳單帳款收費標準,資料年月日';

export interface RevolvingRateTier {
  dataDate: Date;
  issuerName: string;
  cardType: 'general' | 'business';
  tierOrdinal: number;
  ratePlan: 'standard' | 'promotional';
  rateFromPct: number;
  rateToPct: number;
  accountCount: number;
  accountSharePct: number;
}

const tidy = (text: string): string => text.replace(/\r/g, '').replace(/[ \t　]+/g, ' ').replace(/ *\n+ */g, '\n').trim();
const readFile = (csv: string, expected: string, name: string): Map<string, string[]> => {
  const [header, ...rows] = parseCsv(csv);
  if (header?.join(',') !== expected) throw new Error(`信用卡${name}：欄位名稱對不上（${header?.join(',')}），來源格式可能已變更。`);
  const byIssuer = new Map(rows.map((row) => [bankShortName(row[1] ?? ''), row.map(tidy)]));
  if (byIssuer.size !== rows.length || rows.some((row) => row.length !== header.length)) throw new Error(`信用卡${name}：有重複的發卡機構或欄數不對，來源格式可能已變更。`);
  return byIssuer;
};

const parseRocDate = (raw: string, label: string): Date => {
  const match = /^(\d{3})(\d{2})(\d{2})$/.exec(raw);
  if (!match) throw new Error(`${label}：看不懂的資料日期「${raw}」。`);
  return new Date(Date.UTC(Number(match[1]) + 1911, Number(match[2]) - 1, Number(match[3])));
};

const TIER = /(?:(\d+(?:\.\d+)?)%~)?(\d+(?:\.\d+)?)%\(([\d,]+)戶?、(?:占比)?(\d+(?:\.\d+)?)%+\)/;
export const parseRateTiers = (terms: string, issuerName: string, dataDate: Date): RevolvingRateTier[] => {
  const tiers: RevolvingRateTier[] = [];
  let cardType: RevolvingRateTier['cardType'] = 'general';
  let ratePlan: RevolvingRateTier['ratePlan'] = 'standard';
  for (const line of terms.split('\n').map((l) => l.replace(/\s/g, '').replaceAll('（', '(').replaceAll('）', ')'))) {
    const match = TIER.exec(line);
    if (!match) {
      if (line.startsWith('商務卡')) cardType = 'business';
      if (/^(專案利率|\*.*專案利率列示)/.test(line)) ratePlan = 'promotional';
      // 凱基寫在表後面：「以上資訊包含專案利率：6.25%、7.5%、12.25%」
      for (const [, rate] of /包含專案利率：(.*)$/.exec(line)?.[1]?.matchAll(/([\d.]+)%/g) ?? []) {
        const tier = tiers.find((t) => t.rateFromPct === Number(rate));
        if (!tier) throw new Error(`信用卡循環利率 ${issuerName}：表裡沒有專案利率 ${rate}%。`);
        tier.ratePlan = 'promotional';
      }
      continue;
    }
    const [, from, to, accounts, share] = match;
    const figures = { rateFromPct: Number(from ?? to), rateToPct: Number(to), accountCount: Number(accounts!.replaceAll(',', '')), accountSharePct: Number(share) };
    // 台中銀行新、舊級別各列一次，兩邊都有的級別戶數相同，留一份
    if (tiers.some((t) => t.cardType === cardType && t.ratePlan === ratePlan && t.rateFromPct === figures.rateFromPct && t.rateToPct === figures.rateToPct && t.accountCount === figures.accountCount)) continue;
    tiers.push({ dataDate, issuerName, cardType, tierOrdinal: tiers.filter((t) => t.cardType === cardType).length + 1, ratePlan, ...figures });
  }
  // 華南的商務卡跟一般卡合在一起算 100%，彰化分開算
  const sum = (list: RevolvingRateTier[]) => list.reduce((total, t) => total + t.accountSharePct, 0);
  const is100 = (total: number) => Math.abs(total - 100) < 1;
  const byCard = [tiers.filter((t) => t.cardType === 'general'), tiers.filter((t) => t.cardType === 'business')].filter((list) => list.length > 0);
  if (!is100(sum(tiers)) && !byCard.every((list) => is100(sum(list)))) throw new Error(`信用卡循環利率 ${issuerName}：各級占比加起來是 ${sum(tiers).toFixed(2)}%，有沒讀到的級別。`);
  return tiers;
};

const averageOf = (terms: string, name: RegExp, label: string): number => {
  const match = new RegExp(`${name.source}\\s*[:：]\\s*(\\d+(?:\\.\\d+)?)%`).exec(terms);
  return parseSourceNumber(match?.[1], [], label)!;
};

export const parseCreditCardIssuerTerms = (files: { fee: string; annualFee: string; rate: string; installment: string }) => {
  const fees = readFile(files.fee, FEE_HEADER, '各項費用');
  const annualFees = readFile(files.annualFee, ANNUAL_FEE_HEADER, '年費');
  const rates = readFile(files.rate, RATE_HEADER, '循環利率');
  const installments = readFile(files.installment, INSTALLMENT_HEADER, '分期手續費');
  const tiers: RevolvingRateTier[] = [];
  const terms = [...rates].map(([issuerName, rate]) => {
    const fee = fees.get(issuerName);
    const annualFee = annualFees.get(issuerName);
    const installment = installments.get(issuerName);
    if (!fee || !annualFee) throw new Error(`信用卡費用：${issuerName} 有循環利率，沒有年費或各項費用。`);
    const dataDate = parseRocDate(rate[5]!, `信用卡循環利率 ${issuerName}`);
    tiers.push(...parseRateTiers(rate[3]!, issuerName, dataDate));
    return {
      dataDate,
      issuerName,
      averageRevolvingRatePct: averageOf(rate[3]!, /平均數/, `${issuerName} 平均數`),
      medianRevolvingRatePct: averageOf(rate[3]!, /中位數/, `${issuerName} 中位數`),
      modeRevolvingRatePct: averageOf(rate[3]!, /眾\s*位?\s*數/, `${issuerName} 眾數`),
      rateReviewFrequency: rate[4] || null,
      annualFeeTerms: annualFee[2]!,
      interestStartTerms: fee[2]!,
      cashAdvanceFeeTerms: fee[8]!,
      foreignTransactionFeeTerms: fee[6]!,
      latePaymentPenaltyTerms: fee[10]!,
      lostCardFeeTerms: fee[7]!,
      overpaymentRefundFeeTerms: fee[11]!,
      cashAdvanceInstallmentTerms: installment?.[2] ?? null,
      purchaseInstallmentTerms: installment?.[3] ?? null,
      statementInstallmentTerms: installment?.[4] ?? null,
    };
  });
  const unknown = [...fees.keys(), ...annualFees.keys(), ...installments.keys()].filter((name) => !rates.has(name));
  if (unknown.length > 0) throw new Error(`信用卡費用：${[...new Set(unknown)].join('、')} 不在循環利率的檔裡，名稱可能換了寫法。`);
  return { terms, tiers };
};
