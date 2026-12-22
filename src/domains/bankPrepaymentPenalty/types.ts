// 三個 terms 是來源原文（含「未承作」「未收取」），只統一換行；null 是來源把別家銀行的文字貼進來的格子，見 parser.ts。
export interface BankPrepaymentPenaltyPoint {
  bankName: string;
  mortgagePenaltyTerms: string | null;
  autoLoanPenaltyTerms: string | null;
  personalLoanPenaltyTerms: string | null;
  dataDate: Date; // 來源的資料更新年月日
}
