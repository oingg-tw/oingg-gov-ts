-- 貸款餘額和分布六支、基金費用一支、保險公司兩支（使用者 2026-12-26 決定收）。新表、新 view，不動既有的。
BEGIN;
SET LOCAL lock_timeout = '3s';

CREATE TABLE "public"."monthly_loan_balance_by_age" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "loan_type" TEXT NOT NULL,
    "age_group" TEXT NOT NULL,
    "borrower_count" INTEGER NOT NULL,
    "balance_thousand_ntd" DECIMAL(20,0) NOT NULL,
    "average_rate_percent" DECIMAL(13,10) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_loan_balance_by_age_pkey" PRIMARY KEY ("year","month","loan_type","age_group")
);

CREATE VIEW "export"."v_monthly_loan_balances_by_age" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "loan_type",
  "age_group",
  "borrower_count",
  "balance_thousand_ntd",
  "average_rate_percent" AS "average_rate_pct",
  "updated_at"
FROM "public"."monthly_loan_balance_by_age";

COMMENT ON VIEW "export"."v_monthly_loan_balances_by_age" IS
  '個人貸款餘額，按貸款種類和借款人年齡分（聯徵中心，data.gov.tw 21942、24632、32317），一個（月份, loan_type, age_group）一列，2012-01 起。是還沒還的餘額，當月新借的看 v_monthly_new_loans_by_age。不含逾期、催收、呆帳。聯徵中心每季才換檔，最多落後約半年。由 monthly-loan-balance 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_loan_balances_by_age"."loan_type" IS 'mortgage 房貸、personal_loan 信貸、auto_loan 車貸';
COMMENT ON COLUMN "export"."v_monthly_loan_balances_by_age"."age_group" IS 'mortgage 用 age_20_30～age_60_over，personal_loan、auto_loan 用 age_30_under～age_60_over，跟 v_monthly_new_loans_by_age 相同';
COMMENT ON COLUMN "export"."v_monthly_loan_balances_by_age"."borrower_count" IS '人數';
COMMENT ON COLUMN "export"."v_monthly_loan_balances_by_age"."balance_thousand_ntd" IS '還沒還的餘額，新台幣千元';
COMMENT ON COLUMN "export"."v_monthly_loan_balances_by_age"."average_rate_pct" IS '平均利率，%';

CREATE TABLE "public"."monthly_mortgage_balance_by_county" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "county_code" TEXT NOT NULL,
    "county_name" TEXT NOT NULL,
    "borrower_count" INTEGER NOT NULL,
    "balance_thousand_ntd" DECIMAL(20,0) NOT NULL,
    "average_rate_percent" DECIMAL(13,10) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_mortgage_balance_by_county_pkey" PRIMARY KEY ("year","month","county_code")
);

CREATE VIEW "export"."v_monthly_mortgage_balances_by_county" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "county_code",
  "county_name",
  "borrower_count",
  "balance_thousand_ntd",
  "average_rate_percent" AS "average_rate_pct",
  "updated_at"
FROM "public"."monthly_mortgage_balance_by_county";

COMMENT ON VIEW "export"."v_monthly_mortgage_balances_by_county" IS
  '各縣市的房貸餘額、人數和平均利率，按擔保品（房子）所在地分（聯徵中心，data.gov.tw 21944），一個（月份, county_code）一列，2012-01 起。當月新借的看 v_monthly_new_mortgages_by_county。不含逾期、催收、呆帳。聯徵中心每季才換檔，最多落後約半年。由 monthly-loan-balance 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_mortgage_balances_by_county"."county_code" IS '縣市的英文字母代碼，跟 v_monthly_new_mortgages_by_county 相同；S 是改制前的高雄縣，Y 是跨區';
COMMENT ON COLUMN "export"."v_monthly_mortgage_balances_by_county"."county_name" IS '來源原文，寫「台」不寫「臺」';
COMMENT ON COLUMN "export"."v_monthly_mortgage_balances_by_county"."borrower_count" IS '人數';
COMMENT ON COLUMN "export"."v_monthly_mortgage_balances_by_county"."balance_thousand_ntd" IS '還沒還的房貸餘額，新台幣千元';
COMMENT ON COLUMN "export"."v_monthly_mortgage_balances_by_county"."average_rate_pct" IS '平均利率，%';

CREATE TABLE "public"."monthly_personal_loan_distribution" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "loan_type" TEXT NOT NULL,
    "loan_basis" TEXT NOT NULL,
    "borrower_count" INTEGER NOT NULL,
    "total_amount_thousand_ntd" DECIMAL(20,0) NOT NULL,
    "average_amount_thousand_ntd" DECIMAL(16,3) NOT NULL,
    "p25_amount_thousand_ntd" DECIMAL(16,3) NOT NULL,
    "median_amount_thousand_ntd" DECIMAL(16,3) NOT NULL,
    "p75_amount_thousand_ntd" DECIMAL(16,3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_personal_loan_distribution_pkey" PRIMARY KEY ("year","month","loan_type","loan_basis")
);

CREATE VIEW "export"."v_monthly_personal_loan_distributions" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "loan_type",
  "loan_basis",
  "borrower_count",
  "total_amount_thousand_ntd",
  "average_amount_thousand_ntd",
  "p25_amount_thousand_ntd",
  "median_amount_thousand_ntd",
  "p75_amount_thousand_ntd",
  "updated_at"
FROM "public"."monthly_personal_loan_distribution";

COMMENT ON VIEW "export"."v_monthly_personal_loan_distributions" IS
  '有貸款的人，每人借多少：平均、中位數、第 25 和第 75 百分位（聯徵中心，data.gov.tw 13373～13375、21935、21937～21940、54478、54479），一個（月份, loan_type, loan_basis）一列，2012-01 起。同一個人的多筆貸款先加總。不含逾期、催收、呆帳。聯徵中心每季才換檔，最多落後約半年。由 monthly-loan-balance 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_personal_loan_distributions"."loan_type" IS 'mortgage 房貸、personal_loan 信貸、auto_loan 車貸、student_loan 學貸、total 個人全部貸款（還包含其他種類，不是前四項相加）';
COMMENT ON COLUMN "export"."v_monthly_personal_loan_distributions"."loan_basis" IS 'outstanding 還沒還的餘額、new 當月新借的';
COMMENT ON COLUMN "export"."v_monthly_personal_loan_distributions"."borrower_count" IS '人數';
COMMENT ON COLUMN "export"."v_monthly_personal_loan_distributions"."total_amount_thousand_ntd" IS '總金額，新台幣千元';
COMMENT ON COLUMN "export"."v_monthly_personal_loan_distributions"."average_amount_thousand_ntd" IS '每人平均，千元';
COMMENT ON COLUMN "export"."v_monthly_personal_loan_distributions"."p25_amount_thousand_ntd" IS '第 25 百分位，千元';
COMMENT ON COLUMN "export"."v_monthly_personal_loan_distributions"."median_amount_thousand_ntd" IS '中位數，千元';
COMMENT ON COLUMN "export"."v_monthly_personal_loan_distributions"."p75_amount_thousand_ntd" IS '第 75 百分位，千元';

CREATE TABLE "public"."monthly_construction_loan_by_region" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "region_name" TEXT NOT NULL,
    "county_code" TEXT,
    "balance_thousand_ntd" DECIMAL(20,0) NOT NULL,
    "new_loan_amount_thousand_ntd" DECIMAL(20,0) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_construction_loan_by_region_pkey" PRIMARY KEY ("year","month","region_name")
);

CREATE VIEW "export"."v_monthly_construction_loans_by_region" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "region_name",
  "county_code",
  "balance_thousand_ntd",
  "new_loan_amount_thousand_ntd",
  "updated_at"
FROM "public"."monthly_construction_loan_by_region";

COMMENT ON VIEW "export"."v_monthly_construction_loans_by_region" IS
  '建築貸款（借給建商買地、蓋房子的）餘額和當月新增，按地區分（聯徵中心，data.gov.tw 170262、170263），一個（月份, region_name）一列，2021-01 起。全國長歷史看 v_monthly_consumer_loan_balances 的 construction。不含逾期、催收、呆帳。聯徵中心每季才換檔，最多落後約半年。由 monthly-loan-balance 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_construction_loans_by_region"."region_name" IS '八個縣市，其餘合成「其他」；來源原文，寫「台」不寫「臺」';
COMMENT ON COLUMN "export"."v_monthly_construction_loans_by_region"."county_code" IS '縣市的英文字母代碼；「其他」是 null';
COMMENT ON COLUMN "export"."v_monthly_construction_loans_by_region"."balance_thousand_ntd" IS '還沒還的餘額，新台幣千元';
COMMENT ON COLUMN "export"."v_monthly_construction_loans_by_region"."new_loan_amount_thousand_ntd" IS '當月新增的貸款，新台幣千元';

CREATE TABLE "public"."monthly_credit_card_rate_distribution" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "rate_from_percent" INTEGER NOT NULL,
    "rate_to_percent" INTEGER,
    "share_percent" DECIMAL(6,2) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_credit_card_rate_distribution_pkey" PRIMARY KEY ("year","month","rate_from_percent")
);

CREATE VIEW "export"."v_monthly_credit_card_rate_distributions" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "rate_from_percent" AS "rate_from_pct",
  "rate_to_percent" AS "rate_to_pct",
  "share_percent" AS "share_pct",
  "updated_at"
FROM "public"."monthly_credit_card_rate_distribution";

COMMENT ON VIEW "export"."v_monthly_credit_card_rate_distributions" IS
  '信用卡適用利率的級距分布（聯徵中心，data.gov.tw 143859），一個（月份, rate_from_pct）一列，2016-01 起。來源沒有說明占比是按卡片數還是金額算。聯徵中心每季才換檔，最多落後約半年。由 monthly-loan-balance 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_credit_card_rate_distributions"."rate_from_pct" IS '級距下限，年利率 %';
COMMENT ON COLUMN "export"."v_monthly_credit_card_rate_distributions"."rate_to_pct" IS '級距上限，年利率 %；14% 以上那一級是 null';
COMMENT ON COLUMN "export"."v_monthly_credit_card_rate_distributions"."share_pct" IS '占比，%；八級加起來是 100';

CREATE TABLE "public"."annual_loan_delinquency" (
    "year" INTEGER NOT NULL,
    "sex" TEXT NOT NULL,
    "age_group" TEXT NOT NULL,
    "loan_type" TEXT NOT NULL,
    "borrower_count" INTEGER NOT NULL,
    "account_count" INTEGER NOT NULL,
    "credit_limit_million_ntd" DECIMAL(20,0) NOT NULL,
    "balance_million_ntd" DECIMAL(20,0) NOT NULL,
    "overdue_ratio_percent" DECIMAL(10,6),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "annual_loan_delinquency_pkey" PRIMARY KEY ("year","sex","age_group","loan_type")
);

CREATE VIEW "export"."v_annual_loan_delinquencies_by_age" AS
SELECT
  "year",
  "sex",
  "age_group",
  "loan_type",
  "borrower_count",
  "account_count",
  "credit_limit_million_ntd",
  "balance_million_ntd",
  "overdue_ratio_percent" AS "overdue_ratio_pct",
  "updated_at"
FROM "public"."annual_loan_delinquency";

COMMENT ON VIEW "export"."v_annual_loan_delinquencies_by_age" IS
  '個人貸款的逾放比，按性別、年齡、貸款種類分（聯徵中心，data.gov.tw 151726），一個（year, sex, age_group, loan_type）一列，2021 年起，每年年底一次。涵蓋本國銀行和外國銀行在臺分行。由 monthly-loan-balance 匯入寫。';
COMMENT ON COLUMN "export"."v_annual_loan_delinquencies_by_age"."year" IS '西元年，年底的狀況';
COMMENT ON COLUMN "export"."v_annual_loan_delinquencies_by_age"."sex" IS 'male 男、female 女';
COMMENT ON COLUMN "export"."v_annual_loan_delinquencies_by_age"."age_group" IS '來源改過分段：age_20_under／age_20_45／age_45_over 是舊的，age_18_29／age_30_45／age_46_64／age_65_over 是新的，前後年不能直接比；other 是外國人和沒有年齡資料的';
COMMENT ON COLUMN "export"."v_annual_loan_delinquencies_by_age"."loan_type" IS 'mortgage 房貸（含修繕）、auto_loan 車貸、cash_card 現金卡、business 事業體用途（非法人）、other_personal 其他個人放款';
COMMENT ON COLUMN "export"."v_annual_loan_delinquencies_by_age"."borrower_count" IS '人數';
COMMENT ON COLUMN "export"."v_annual_loan_delinquencies_by_age"."account_count" IS '件數';
COMMENT ON COLUMN "export"."v_annual_loan_delinquencies_by_age"."credit_limit_million_ntd" IS '額度，新台幣百萬元';
COMMENT ON COLUMN "export"."v_annual_loan_delinquencies_by_age"."balance_million_ntd" IS '餘額，新台幣百萬元';
COMMENT ON COLUMN "export"."v_annual_loan_delinquencies_by_age"."overdue_ratio_pct" IS '逾期放款比率，%（1 = 1%）；來源是小數，已乘 100；null 是餘額為 0，算不出來';

CREATE TABLE "public"."monthly_fund_expense" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "fund_tax_id" TEXT NOT NULL,
    "fund_type_code" TEXT NOT NULL,
    "company_name" TEXT NOT NULL,
    "fund_name" TEXT NOT NULL,
    "brokerage_fee_ntd" DECIMAL(20,0) NOT NULL,
    "brokerage_fee_percent" DECIMAL(12,5) NOT NULL,
    "transaction_tax_ntd" DECIMAL(20,0) NOT NULL,
    "transaction_tax_percent" DECIMAL(12,5) NOT NULL,
    "management_fee_ntd" DECIMAL(20,0) NOT NULL,
    "management_fee_percent" DECIMAL(12,5) NOT NULL,
    "custody_fee_ntd" DECIMAL(20,0) NOT NULL,
    "custody_fee_percent" DECIMAL(12,5) NOT NULL,
    "guarantee_fee_ntd" DECIMAL(20,0) NOT NULL,
    "guarantee_fee_percent" DECIMAL(12,5) NOT NULL,
    "other_expense_ntd" DECIMAL(20,0) NOT NULL,
    "other_expense_percent" DECIMAL(12,5) NOT NULL,
    "total_expense_ntd" DECIMAL(20,0) NOT NULL,
    "total_expense_percent" DECIMAL(12,5) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_fund_expense_pkey" PRIMARY KEY ("year","month","fund_tax_id")
);

CREATE VIEW "export"."v_monthly_fund_expenses" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "fund_tax_id",
  "fund_type_code",
  "company_name",
  "fund_name",
  "brokerage_fee_ntd",
  "brokerage_fee_percent" AS "brokerage_fee_pct",
  "transaction_tax_ntd",
  "transaction_tax_percent" AS "transaction_tax_pct",
  "management_fee_ntd",
  "management_fee_percent" AS "management_fee_pct",
  "custody_fee_ntd",
  "custody_fee_percent" AS "custody_fee_pct",
  "guarantee_fee_ntd",
  "guarantee_fee_percent" AS "guarantee_fee_pct",
  "other_expense_ntd",
  "other_expense_percent" AS "other_expense_pct",
  "total_expense_ntd",
  "total_expense_percent" AS "total_expense_pct",
  "updated_at"
FROM "public"."monthly_fund_expense";

COMMENT ON VIEW "export"."v_monthly_fund_expenses" IS
  '境內基金每個月實際扣的各項費用（投信投顧公會，data.gov.tw 46443），一個（月份, fund_tax_id）一列。來源只有最新一個月，次月中旬公布，2026-11 起累積，更早的沒有。由 monthly-fund-expense 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_fund_expenses"."fund_tax_id" IS '基金統編，一檔基金一個，不分級別';
COMMENT ON COLUMN "export"."v_monthly_fund_expenses"."fund_type_code" IS '公會的基金類型代號，同 v_fund_profiles';
COMMENT ON COLUMN "export"."v_monthly_fund_expenses"."company_name" IS '投信公司';
COMMENT ON COLUMN "export"."v_monthly_fund_expenses"."brokerage_fee_ntd" IS '買賣證券的手續費，新台幣元';
COMMENT ON COLUMN "export"."v_monthly_fund_expenses"."brokerage_fee_pct" IS '占當月平均淨資產的 %，是一個月的，不是年率';
COMMENT ON COLUMN "export"."v_monthly_fund_expenses"."transaction_tax_ntd" IS '證券交易稅，新台幣元';
COMMENT ON COLUMN "export"."v_monthly_fund_expenses"."transaction_tax_pct" IS '占當月平均淨資產的 %，是一個月的，不是年率';
COMMENT ON COLUMN "export"."v_monthly_fund_expenses"."management_fee_ntd" IS '經理費，新台幣元';
COMMENT ON COLUMN "export"."v_monthly_fund_expenses"."management_fee_pct" IS '占當月平均淨資產的 %，是一個月的，不是年率';
COMMENT ON COLUMN "export"."v_monthly_fund_expenses"."custody_fee_ntd" IS '保管費，新台幣元';
COMMENT ON COLUMN "export"."v_monthly_fund_expenses"."custody_fee_pct" IS '占當月平均淨資產的 %，是一個月的，不是年率';
COMMENT ON COLUMN "export"."v_monthly_fund_expenses"."guarantee_fee_ntd" IS '保證費，新台幣元';
COMMENT ON COLUMN "export"."v_monthly_fund_expenses"."guarantee_fee_pct" IS '占當月平均淨資產的 %，是一個月的，不是年率';
COMMENT ON COLUMN "export"."v_monthly_fund_expenses"."other_expense_ntd" IS '其他費用，新台幣元';
COMMENT ON COLUMN "export"."v_monthly_fund_expenses"."other_expense_pct" IS '占當月平均淨資產的 %，是一個月的，不是年率';
COMMENT ON COLUMN "export"."v_monthly_fund_expenses"."total_expense_ntd" IS '合計，來源給的；ETF 和部分組合型、指數型基金比六項相加少，來源沒有說明，新台幣元';
COMMENT ON COLUMN "export"."v_monthly_fund_expenses"."total_expense_pct" IS '占當月平均淨資產的 %，是一個月的，不是年率';

CREATE TABLE "public"."quarterly_insurer_financial" (
    "year" INTEGER NOT NULL,
    "quarter" INTEGER NOT NULL,
    "insurer_name" TEXT NOT NULL,
    "total_assets_thousand_ntd" DECIMAL(20,0) NOT NULL,
    "total_liabilities_thousand_ntd" DECIMAL(20,0) NOT NULL,
    "equity_thousand_ntd" DECIMAL(20,0) NOT NULL,
    "paid_in_capital_thousand_ntd" DECIMAL(20,0) NOT NULL,
    "operating_revenue_thousand_ntd" DECIMAL(20,0),
    "net_income_thousand_ntd" DECIMAL(20,0),
    "eps_ntd" DECIMAL(12,4),
    "overdue_loan_ratio_percent" DECIMAL(16,10) NOT NULL,
    "allowance_coverage_ratio_percent" DECIMAL(20,10),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quarterly_insurer_financial_pkey" PRIMARY KEY ("year","quarter","insurer_name")
);

CREATE VIEW "export"."v_quarterly_insurer_financials" AS
SELECT
  "year",
  "quarter",
  "insurer_name",
  "total_assets_thousand_ntd",
  "total_liabilities_thousand_ntd",
  "equity_thousand_ntd",
  "paid_in_capital_thousand_ntd",
  "operating_revenue_thousand_ntd",
  "net_income_thousand_ntd",
  "eps_ntd",
  "overdue_loan_ratio_percent" AS "overdue_loan_ratio_pct",
  "allowance_coverage_ratio_percent" AS "allowance_coverage_ratio_pct",
  "updated_at"
FROM "public"."quarterly_insurer_financial";

COMMENT ON VIEW "export"."v_quarterly_insurer_financials" IS
  '各家保險公司的財務報表摘要（保險業公開資訊觀測站，data.gov.tw 7190），一個（year, quarter, insurer_name）一列。來源每家只有最新一季，2026 Q3 起累積；已經結束或合併的公司停在它的最後一季。由 insurer-financial 匯入寫。';
COMMENT ON COLUMN "export"."v_quarterly_insurer_financials"."year" IS '西元年';
COMMENT ON COLUMN "export"."v_quarterly_insurer_financials"."quarter" IS '1～4';
COMMENT ON COLUMN "export"."v_quarterly_insurer_financials"."insurer_name" IS '來源沒有代碼；同名才能跟 v_quarterly_insurer_disputes 接';
COMMENT ON COLUMN "export"."v_quarterly_insurer_financials"."total_assets_thousand_ntd" IS '資產總額，新台幣千元';
COMMENT ON COLUMN "export"."v_quarterly_insurer_financials"."total_liabilities_thousand_ntd" IS '負債總額，千元';
COMMENT ON COLUMN "export"."v_quarterly_insurer_financials"."equity_thousand_ntd" IS '權益，千元；負的是資不抵債';
COMMENT ON COLUMN "export"."v_quarterly_insurer_financials"."paid_in_capital_thousand_ntd" IS '實收資本額，千元；平臺寫「元」，實際是千元';
COMMENT ON COLUMN "export"."v_quarterly_insurer_financials"."operating_revenue_thousand_ntd" IS '營業收入，千元；null 是來源空白，2026 年起多半空白';
COMMENT ON COLUMN "export"."v_quarterly_insurer_financials"."net_income_thousand_ntd" IS '稅後損益，千元；null 是來源空白，目前幾乎都是空白';
COMMENT ON COLUMN "export"."v_quarterly_insurer_financials"."eps_ntd" IS '每股盈餘，元；null 是來源空白';
COMMENT ON COLUMN "export"."v_quarterly_insurer_financials"."overdue_loan_ratio_pct" IS '逾期放款比率，%';
COMMENT ON COLUMN "export"."v_quarterly_insurer_financials"."allowance_coverage_ratio_pct" IS '備抵呆帳覆蓋率，%；null 是來源空白';

CREATE TABLE "public"."annual_insurer_business_overview" (
    "year" INTEGER NOT NULL,
    "insurer_name" TEXT NOT NULL,
    "insurance_type" TEXT NOT NULL,
    "market_share_percent" DECIMAL(8,4) NOT NULL,
    "premium_income_ntd" DECIMAL(20,0) NOT NULL,
    "claims_paid_ntd" DECIMAL(20,0) NOT NULL,
    "retained_premium_ntd" DECIMAL(20,0),
    "retained_claims_ntd" DECIMAL(20,0),
    "reinsurance_premium_ntd" DECIMAL(20,0),
    "average_new_policy_insured_amount_ntd" DECIMAL(16,2),
    "average_inforce_policy_insured_amount_ntd" DECIMAL(16,2),
    "average_new_policy_premium_ntd" DECIMAL(16,2),
    "average_inforce_policy_premium_ntd" DECIMAL(16,2),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "annual_insurer_business_overview_pkey" PRIMARY KEY ("year","insurer_name")
);

CREATE VIEW "export"."v_annual_insurer_business_overviews" AS
SELECT
  "year",
  "insurer_name",
  "insurance_type",
  "market_share_percent" AS "market_share_pct",
  "premium_income_ntd",
  "claims_paid_ntd",
  "retained_premium_ntd",
  "retained_claims_ntd",
  "reinsurance_premium_ntd",
  "average_new_policy_insured_amount_ntd",
  "average_inforce_policy_insured_amount_ntd",
  "average_new_policy_premium_ntd",
  "average_inforce_policy_premium_ntd",
  "updated_at"
FROM "public"."annual_insurer_business_overview";

COMMENT ON VIEW "export"."v_annual_insurer_business_overviews" IS
  '各家保險公司每年的市占率、保費和理賠（保險業公開資訊觀測站，data.gov.tw 7193、7194），一個（year, insurer_name）一列。來源每家只有最新一年，2025 年起累積；已經結束的公司停在它的最後一年。由 insurer-financial 匯入寫。';
COMMENT ON COLUMN "export"."v_annual_insurer_business_overviews"."year" IS '西元年';
COMMENT ON COLUMN "export"."v_annual_insurer_business_overviews"."insurer_name" IS '來源沒有代碼';
COMMENT ON COLUMN "export"."v_annual_insurer_business_overviews"."insurance_type" IS 'life 壽險、non_life 產險';
COMMENT ON COLUMN "export"."v_annual_insurer_business_overviews"."market_share_pct" IS '市場占有率，%；壽險、產險分開算';
COMMENT ON COLUMN "export"."v_annual_insurer_business_overviews"."premium_income_ntd" IS '保費收入，新台幣元；產險含分進的再保';
COMMENT ON COLUMN "export"."v_annual_insurer_business_overviews"."claims_paid_ntd" IS '壽險是保險給付，產險是保險賠款（含再保），新台幣元';
COMMENT ON COLUMN "export"."v_annual_insurer_business_overviews"."retained_premium_ntd" IS '自留保費，元；只有產險';
COMMENT ON COLUMN "export"."v_annual_insurer_business_overviews"."retained_claims_ntd" IS '自留賠款，元；只有產險';
COMMENT ON COLUMN "export"."v_annual_insurer_business_overviews"."reinsurance_premium_ntd" IS '再保費支出，元；只有產險';
COMMENT ON COLUMN "export"."v_annual_insurer_business_overviews"."average_new_policy_insured_amount_ntd" IS '個人壽險新契約平均保額，元；只有壽險';
COMMENT ON COLUMN "export"."v_annual_insurer_business_overviews"."average_inforce_policy_insured_amount_ntd" IS '個人壽險有效契約平均保額，元；只有壽險';
COMMENT ON COLUMN "export"."v_annual_insurer_business_overviews"."average_new_policy_premium_ntd" IS '個人壽險新契約平均保費，元；只有壽險';
COMMENT ON COLUMN "export"."v_annual_insurer_business_overviews"."average_inforce_policy_premium_ntd" IS '個人壽險有效契約平均保費，元；只有壽險';

COMMIT;
