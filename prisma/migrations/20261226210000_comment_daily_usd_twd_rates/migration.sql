-- 只加說明，不動資料和欄位：2026-12-26 起最近的交易日由央行每日收盤匯率檔補上。
COMMENT ON VIEW "export"."v_daily_usd_twd_rates" IS
  '新台幣對美元即期匯率（中央銀行），一個交易日一列，1992-01-04 起，每 1 美元兌新台幣元。以統計資料庫 EG51D01en 為主，它每月底才補上個月；比它新的交易日用每日收盤匯率檔（data.gov.tw 7232）補，只有收盤價。由 daily-usd-twd-rate 匯入寫。';
COMMENT ON COLUMN "export"."v_daily_usd_twd_rates"."interbank_closing_rate" IS '台北外匯市場銀行間收盤價，一般報導引用的數字';
COMMENT ON COLUMN "export"."v_daily_usd_twd_rates"."bank_buying_rate" IS '銀行對客戶買匯；最近一到兩個月是 null，統計資料庫補到時才有';
COMMENT ON COLUMN "export"."v_daily_usd_twd_rates"."bank_selling_rate" IS '銀行對客戶賣匯；最近一到兩個月是 null，統計資料庫補到時才有';
