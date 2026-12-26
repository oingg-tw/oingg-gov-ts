// 三個 terms 是來源原文（含「未承作」「未收取」），只統一換行；null 是來源把別家銀行的文字貼進來的格子，見 parser.ts。
export interface BankPrepaymentPenaltyPoint {
  bankName: string;
  mortgagePenaltyTerms: string | null;
  autoLoanPenaltyTerms: string | null;
  personalLoanPenaltyTerms: string | null;
  dataDate: Date; // 來源的資料更新年月日
}

export type MortgagePenaltyBase =
  | 'prepaid_principal' // 提前還的本金
  | 'principal_repaid_in_3_months_before_release' // 塗銷（永豐是清償）前三個月內還的本金
  | 'outstanding_principal' // 還清時的貸款餘額
  | 'average_outstanding_principal_3_months' // 還清前三個月月底餘額的平均
  | 'original_loan_amount'; // 原貸款金額

export type MortgagePenaltyTrigger =
  | 'none' // 免收，view 給 null
  | 'any_prepayment' // 提前還一部分就收，含原文沒有限定要全部還清的
  | 'partial_repayment' // 只還一部分
  | 'full_repayment' // 全部還清
  | 'lien_release'; // 還清並塗銷抵押權

/** 這家銀行為什麼沒有整理出比率 */
export type MortgageTierMissingReason =
  | 'source_error' // 來源把別家的文字貼進這一格，原文是 null
  | 'not_offered' // 未承作
  | 'not_a_rate' // 照月付金的期數收，不是百分比
  | 'rate_missing' // 原文的比率是空白
  | 'period_missing'; // 原文有比率，沒寫各適用多久

export interface MortgagePrepaymentPenaltyTier {
  bankName: string;
  planOrdinal: number;
  planName: string | null; // 只有一種方案的是 null
  fromMonth: number; // 撥款後第幾個月，頭尾都含
  toMonth: number | null; // null 是沒有期限（寫明免收的方案）
  penaltyRatePct: number;
  penaltyBase: MortgagePenaltyBase | null; // 免收的方案是 null
  penaltyTrigger: MortgagePenaltyTrigger;
  dataDate: Date;
}
