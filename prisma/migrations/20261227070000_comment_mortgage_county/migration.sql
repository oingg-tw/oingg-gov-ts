-- 更正說明：各縣市加總比全國少的原因，來源的資料集描述有寫。
COMMENT ON VIEW "export"."v_monthly_mortgage_balances_by_county" IS
  '各縣市的房貸餘額、人數和平均利率，按擔保品（房子）所在地分（聯徵中心，data.gov.tw 21944），一個（月份, county_code）一列，2012-01 起。包含房屋修繕貸款。當月新借的看 v_monthly_new_mortgages_by_county。沒有縣市資料的房貸不算在內，所以各縣市加起來比 v_monthly_loan_balances_by_age 的 mortgage 少約一成，看全國總額用後者。不含逾期、催收、呆帳。聯徵中心每季才換檔，最多落後約半年。由 monthly-loan-balance 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_mortgage_balances_by_county"."county_code" IS '縣市的英文字母代碼，跟 v_monthly_new_mortgages_by_county 相同；S 是改制前的高雄縣，Y 是擔保品跨兩個以上縣市';
COMMENT ON COLUMN "export"."v_monthly_mortgage_balances_by_county"."borrower_count" IS '人數；同一個人的多筆房貸加總成一筆';
COMMENT ON COLUMN "export"."v_monthly_mortgage_balances_by_county"."average_rate_pct" IS '平均利率，%。來源寫「平均撥款利率」，但 2022 年升息後馬上跟著漲，是現在的利率，不是當初借的';
