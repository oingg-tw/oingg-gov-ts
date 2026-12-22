export interface FinancialInstitutionPostedRatePoint {
  institutionCode: string; // 金融機構代號 7 碼，前 3 碼是銀行代碼，例如 0040000
  institutionName: string;
  rateItemCode: string; // 牌告利率項目 2 碼，例如 30 定期存款、61 指數房貸之指標利率
  rateItemName: string;
  termFromDays: number; // 存期起訖天數（一個月算 30 天）；沒有存期的項目是 0，view 轉成 null
  termToDays: number; // 9999、99999 是沒有上限，view 轉成 null
  termName: string | null; // 例如「1年」；沒有存期的項目是 null
  amountTierMillionNtd: number; // 額度（百萬元）；0 是「一般」，view 轉成 null
  effectiveDate: Date; // 生效日期，銀行提前報送時會是未來的日期
  fixedRatePct: number | null; // 固定利率，百分比；沒有這種計息方式是 null
  floatingRatePct: number | null; // 機動利率，百分比；沒有這種計息方式是 null
}
