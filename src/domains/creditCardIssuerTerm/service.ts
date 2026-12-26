import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseCreditCardIssuerTerms } from '@/domains/creditCardIssuerTerm/parser';
import { ingestSeries } from '@/shared/ingestSeries';

// 銀行公會彙整、銀行局公布的信用卡收費：各項費用 data.gov.tw/dataset/11711、年費 11712、循環利率 11713、分期手續費 11714。不定期換版、只放最新一版。
// 正式環境讀的是銅層那份，見 shared/bronze.ts 的 LOCAL_ONLY_HOSTS。
const url = (id: number) => `https://www.banking.gov.tw/webdowndoc?file=/stat/itopendata/banking${id}.csv`;
export const CSV_URLS = { fee: url(11711), annualFee: url(11712), rate: url(11713), installment: url(11714) };
export const EXPORT_DATASET = 'v_credit_card_issuer_terms'; // = export view 名；v_credit_card_revolving_rate_tiers 同一次匯入寫

export const ingestCreditCardIssuerTerm = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const { content: rate, lastModified } = await fetchOpenDataCsv(CSV_URLS.rate);
    const { terms, tiers } = parseCreditCardIssuerTerms({
      rate,
      fee: (await fetchOpenDataCsv(CSV_URLS.fee)).content,
      annualFee: (await fetchOpenDataCsv(CSV_URLS.annualFee)).content,
      installment: (await fetchOpenDataCsv(CSV_URLS.installment)).content,
    });
    return {
      tables: [
        { model: 'CreditCardIssuerTerm', keys: ['dataDate', 'issuerName'], rows: terms },
        { model: 'CreditCardRevolvingRateTier', keys: ['dataDate', 'issuerName', 'cardType', 'tierOrdinal'], rows: tiers },
      ],
      dates: terms.map((t) => t.dataDate),
      sourceLastModified: lastModified,
    };
  });
