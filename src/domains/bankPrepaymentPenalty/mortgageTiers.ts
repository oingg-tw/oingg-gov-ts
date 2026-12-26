import { createHash } from 'node:crypto';
import type {
  BankPrepaymentPenaltyPoint,
  MortgagePenaltyBase,
  MortgagePenaltyTrigger,
  MortgagePrepaymentPenaltyTier,
  MortgageTierMissingReason,
} from '@/domains/bankPrepaymentPenalty/types';

// 房貸違約金的原文 37 家寫法都不同，不用程式猜：2026-12-26 逐家讀過後寫成下面的表。
// 每家記著原文的指紋，來源換了那家的文字就對不上、匯入丟錯，要重讀那一家再改這裡，數字不會悄悄過期。

interface Plan {
  name: string | null;
  base: MortgagePenaltyBase | null;
  trigger: MortgagePenaltyTrigger;
  tiers: { fromMonth: number; toMonth: number | null; ratePct: number }[];
}

/** 第一年、第二年、第三年…各收幾 % */
const yearly = (...rates: number[]): Plan['tiers'] => rates.map((ratePct, i) => ({ fromMonth: i * 12 + 1, toMonth: (i + 1) * 12, ratePct }));
const plan = (trigger: MortgagePenaltyTrigger, base: MortgagePenaltyBase, tiers: Plan['tiers'], name: string | null = null): Plan => ({ name, base, trigger, tiers });

const RELEASE_3_MONTHS = ['lien_release', 'principal_repaid_in_3_months_before_release'] as const;

/** plans 裡名稱相同的是同一種方案、不同情況收的（元大） */
export const MORTGAGE_PLANS: Record<string, { fingerprint: string; plans: Plan[]; missingReason?: MortgageTierMissingReason }> = {
  臺灣銀行: { fingerprint: 'ff5e6a1c77ee', plans: [plan('full_repayment', 'prepaid_principal', yearly(1, 0.7, 0.5))] },
  臺灣土地銀行: { fingerprint: '9d64826ce0e0', plans: [plan(...RELEASE_3_MONTHS, yearly(1, 0.75, 0.5))] },
  合作金庫銀行: { fingerprint: '9b546bbc5640', plans: [plan(...RELEASE_3_MONTHS, yearly(1, 0.75, 0.5))] },
  華南銀行: { fingerprint: 'fc1007f82f6f', plans: [plan('lien_release', 'prepaid_principal', yearly(1, 0.8, 0.6))] },
  第一銀行: {
    fingerprint: 'e1aae9736ddb',
    plans: [
      plan('any_prepayment', 'prepaid_principal', yearly(1, 0.9, 0.8), '一般房貸(一)'),
      plan(...RELEASE_3_MONTHS, yearly(1.2, 1.1, 1), '一般房貸(二)'),
    ],
  },
  彰化銀行: { fingerprint: '77469aabdb0c', plans: [plan(...RELEASE_3_MONTHS, yearly(1, 0.8, 0.6))] },
  兆豐銀行: { fingerprint: '965268434793', plans: [plan('any_prepayment', 'prepaid_principal', yearly(1, 0.5))] },
  臺灣中小企業銀行: { fingerprint: '0a47caccc95c', plans: [plan(...RELEASE_3_MONTHS, yearly(1, 0.8, 0.6))] },
  台北富邦銀行: { fingerprint: '799510b092d8', plans: [plan('lien_release', 'prepaid_principal', yearly(1, 0.75, 0.5))] },
  中國信託銀行: {
    fingerprint: 'ec840d00c94a',
    plans: [
      { name: '一般利率房貸', base: null, trigger: 'none', tiers: [{ fromMonth: 1, toMonth: null, ratePct: 0 }] },
      plan('lien_release', 'original_loan_amount', yearly(1, 0.8, 0.6), '優惠利率房貸'),
    ],
  },
  永豐銀行: { fingerprint: '8f24e19ebd4f', plans: [plan('full_repayment', 'principal_repaid_in_3_months_before_release', yearly(1.5, 1, 0.5))] },
  上海銀行: { fingerprint: 'e751b8300c4e', plans: [plan('lien_release', 'prepaid_principal', yearly(1, 0.75, 0.5))] },
  連線商業銀行: { fingerprint: '864f57836796', plans: [], missingReason: 'not_offered' },
  玉山銀行: { fingerprint: '0883fbcd8bde', plans: [plan(...RELEASE_3_MONTHS, yearly(2, 1, 0.5))] },
  渣打銀行: { fingerprint: 'c01790f2c272', plans: [plan('any_prepayment', 'prepaid_principal', yearly(1.5, 1, 0.5))] },
  匯豐銀行: { fingerprint: 'df85fce85cbb', plans: [plan(...RELEASE_3_MONTHS, yearly(2, 1.5, 1))] },
  星展銀行: { fingerprint: 'a44d604d3678', plans: [], missingReason: 'not_a_rate' }, // 照月付金收 0～2 期，不是百分比
  遠東銀行: { fingerprint: '7a8d8a887367', plans: [], missingReason: 'rate_missing' }, // 契約範本，比率是空白
  將來商業銀行: { fingerprint: 'caa3dfd71695', plans: [plan('full_repayment', 'prepaid_principal', yearly(0.8, 0.6, 0.4))] },
  聯邦銀行: { fingerprint: 'd84d03c48706', plans: [plan('any_prepayment', 'prepaid_principal', yearly(1, 0.75, 0.5))] },
  台灣新光銀行: {
    fingerprint: '833f469a33a0',
    plans: [
      plan('any_prepayment', 'prepaid_principal', yearly(1, 0.75, 0.5), '限制清償'),
      plan('lien_release', 'prepaid_principal', yearly(1, 0.75, 0.5), '限制塗銷'),
    ],
  },
  元大銀行: {
    fingerprint: '38eb44ab3291',
    plans: [
      plan('full_repayment', 'prepaid_principal', yearly(1.5, 1.25, 1)),
      plan('partial_repayment', 'prepaid_principal', yearly(1, 0.75, 0.5)),
    ],
  },
  凱基銀行: {
    fingerprint: 'c5fedf764e09',
    plans: [
      plan(
        'lien_release',
        'outstanding_principal',
        [
          { fromMonth: 1, toMonth: 6, ratePct: 2 },
          { fromMonth: 7, toMonth: 12, ratePct: 1.5 },
        ],
        '限制清償期間一年'
      ),
      plan('lien_release', 'outstanding_principal', yearly(2, 1.5), '限制清償期間二年'),
      plan('lien_release', 'outstanding_principal', yearly(2, 1.5, 1), '限制清償期間三年'),
    ],
  },
  台中銀行: { fingerprint: 'b4aad12c7142', plans: [plan('any_prepayment', 'prepaid_principal', yearly(1, 0.75, 0.5))] },
  高雄銀行: { fingerprint: 'aa2a2dfcfa50', plans: [plan('lien_release', 'prepaid_principal', yearly(1, 0.5))] },
  京城銀行: { fingerprint: '0f71fbbf924b', plans: [plan('any_prepayment', 'prepaid_principal', yearly(1, 0.9, 0.8))] },
  陽信銀行: { fingerprint: 'aaca9157d82f', plans: [plan(...RELEASE_3_MONTHS, yearly(1, 0.75, 0.5))] },
  三信銀行: { fingerprint: '906a97874e31', plans: [plan(...RELEASE_3_MONTHS, yearly(1, 0.75))] },
  板信銀行: { fingerprint: 'ed3f3b8a5588', plans: [plan('lien_release', 'outstanding_principal', yearly(1, 0.75, 0.5))] },
  華泰銀行: { fingerprint: '94e7d631c96f', plans: [plan('any_prepayment', 'prepaid_principal', yearly(1, 0.9, 0.8))] },
  安泰銀行: { fingerprint: '22b69acd75be', plans: [], missingReason: 'period_missing' }, // 有三個比率，但沒寫每段多久
  瑞興銀行: { fingerprint: 'c7b6fcf65508', plans: [plan('lien_release', 'average_outstanding_principal_3_months', yearly(1, 0.8, 0.5))] },
  農業金庫: { fingerprint: '787a3e4ef378', plans: [plan('any_prepayment', 'prepaid_principal', yearly(1, 0.75, 0.5))] },
  王道銀行: { fingerprint: '874235189d02', plans: [plan('full_repayment', 'prepaid_principal', yearly(1.5, 1, 0.5))] },
  樂天銀行: { fingerprint: '864f57836796', plans: [], missingReason: 'not_offered' },
};

const fingerprintOf = (terms: string): string => createHash('sha256').update(terms).digest('hex').slice(0, 12);

export const structureMortgageTerms = (points: BankPrepaymentPenaltyPoint[]) => {
  const changed = points.filter((p) => p.mortgagePenaltyTerms !== null && MORTGAGE_PLANS[p.bankName]?.fingerprint !== fingerprintOf(p.mortgagePenaltyTerms));
  if (changed.length > 0) {
    const list = changed.map((p) => `${p.bankName} ${fingerprintOf(p.mortgagePenaltyTerms!)}`).join('、');
    throw new Error(`銀行局提前清償違約金的房貸原文跟整理時不同，要重讀再改 mortgageTiers.ts：${list}`);
  }

  const banks = points.map((p) => ({
    ...p,
    mortgageTierMissingReason: p.mortgagePenaltyTerms === null ? ('source_error' as const) : (MORTGAGE_PLANS[p.bankName]!.missingReason ?? null),
  }));
  const tiers = points
    .filter((p) => p.mortgagePenaltyTerms !== null)
    .flatMap(({ bankName, dataDate }): MortgagePrepaymentPenaltyTier[] => {
      const { plans } = MORTGAGE_PLANS[bankName]!;
      const names = [...new Set(plans.map(({ name }) => name))];
      return plans.flatMap(({ name, base, trigger, tiers: periods }) =>
        periods.map(({ fromMonth, toMonth, ratePct }) => ({
          bankName,
          planOrdinal: names.indexOf(name) + 1,
          planName: name,
          fromMonth,
          toMonth,
          penaltyRatePct: ratePct,
          penaltyBase: base,
          penaltyTrigger: trigger,
          dataDate,
        }))
      );
    });
  return { banks, tiers };
};
