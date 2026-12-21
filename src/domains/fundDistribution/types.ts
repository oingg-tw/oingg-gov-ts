export interface FundDistributionPoint {
  recordDate: Date; // 配息基準日（YYYYMMDD 轉成的 UTC 日期），跟 fundTaxId 一起是唯一鍵
  fundTaxId: string; // 基金統編（含級別字尾，例如 31968075B），跟 v_fund_profiles.fund_tax_id 同一套
  fundTypeCode: string; // 基金類型，例如 AC21，同 v_fund_profiles 的 fund_type_code
  fundName: string;
  distributionCurrency: string; // 配息幣別（ISO 4217），可能跟計價幣別不同
  exDividendDate: Date; // 除息日
  paymentDate: Date; // 收益分配發放日
  cashDistributionPerUnit: number; // 每單位分派金額，以配息幣別計
}
