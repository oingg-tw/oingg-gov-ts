-- 利率健檢的四份來源（使用者 2026-12-22 決定先收；貸款 12-22 起算在金融理財範圍內）。只加不改：四張新表＋四個新 view。
--   financial_institution_posted_rate → v_financial_institution_posted_rates：央行牌告存放款利率（data.gov.tw 9464）
--   monthly_new_loan_by_age → v_monthly_new_loans_by_age：聯徵中心房貸、個人信貸年齡別（21946、24633）
--   monthly_new_mortgage_by_county → v_monthly_new_mortgages_by_county：聯徵中心房貸縣市別（21948）
--   bank_prepayment_penalty → v_bank_prepayment_penalties：銀行局提前清償違約金條件（11828）
-- view 名、欄名數據中台 12-22 核過。etl_reader 的 SELECT 由 export schema 的 ALTER DEFAULT PRIVILEGES 自動補上。
-- 新表一開始是空的，部署後第一次匯入（排程或手動觸發）才寫進去。
BEGIN;
SET LOCAL lock_timeout = '3s';

-- prisma migrate diff 產生，加上 schema 前綴
CREATE TABLE "public"."financial_institution_posted_rate" (
    "institution_code" TEXT NOT NULL,
    "rate_item_code" TEXT NOT NULL,
    "term_from_days" INTEGER NOT NULL,
    "term_to_days" INTEGER NOT NULL,
    "amount_tier_million_ntd" INTEGER NOT NULL,
    "institution_name" TEXT NOT NULL,
    "rate_item_name" TEXT NOT NULL,
    "term_name" TEXT,
    "effective_date" DATE NOT NULL,
    "fixed_rate_pct" DECIMAL(8,4),
    "floating_rate_pct" DECIMAL(8,4),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "financial_institution_posted_rate_pkey" PRIMARY KEY ("institution_code","rate_item_code","term_from_days","term_to_days","amount_tier_million_ntd")
);

CREATE TABLE "public"."monthly_new_loan_by_age" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "loan_type" TEXT NOT NULL,
    "age_group" TEXT NOT NULL,
    "borrower_count" INTEGER NOT NULL,
    "loan_amount_thousand_ntd" INTEGER NOT NULL,
    "average_rate_pct" DECIMAL(13,10) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_new_loan_by_age_pkey" PRIMARY KEY ("year","month","loan_type","age_group")
);

CREATE TABLE "public"."monthly_new_mortgage_by_county" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "county_code" TEXT NOT NULL,
    "county_name" TEXT NOT NULL,
    "borrower_count" INTEGER NOT NULL,
    "loan_amount_thousand_ntd" INTEGER NOT NULL,
    "average_rate_pct" DECIMAL(13,10) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_new_mortgage_by_county_pkey" PRIMARY KEY ("year","month","county_code")
);

CREATE TABLE "public"."bank_prepayment_penalty" (
    "bank_name" TEXT NOT NULL,
    "mortgage_penalty_terms" TEXT,
    "auto_loan_penalty_terms" TEXT,
    "personal_loan_penalty_terms" TEXT,
    "data_date" DATE NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bank_prepayment_penalty_pkey" PRIMARY KEY ("bank_name")
);

CREATE VIEW "export"."v_financial_institution_posted_rates" AS
SELECT
  "institution_code",
  "institution_name",
  "rate_item_code",
  "rate_item_name",
  NULLIF("term_from_days", 0) AS "term_from_days",
  CASE WHEN "term_to_days" BETWEEN 1 AND 9998 THEN "term_to_days" END AS "term_to_days",
  "term_name",
  NULLIF("amount_tier_million_ntd", 0) AS "amount_tier_million_ntd",
  "effective_date",
  "fixed_rate_pct",
  "floating_rate_pct",
  "updated_at"
FROM "public"."financial_institution_posted_rate";

COMMENT ON VIEW "export"."v_financial_institution_posted_rates" IS
  '金融機構現行牌告存放款利率（data.gov.tw 9464，中央銀行），全體銀行、信用合作社、中華郵政，一家一個項目、存期、額度一列。只有現況，每個工作日的檔整批換掉，沒有歷史。每列是最新報送的那筆，effective_date 可能是未來的日期。基準利率 62＝指標利率 67＋一定比率 68。牌告不是實際承作利率：房貸實際利率＝指標利率 61 或 73＋各行加碼。由 financial-institution-posted-rate 匯入寫。';
COMMENT ON COLUMN "export"."v_financial_institution_posted_rates"."institution_code" IS '金融機構代號 7 碼字串，前 3 碼是銀行代碼（例 0040000 臺灣銀行）';
COMMENT ON COLUMN "export"."v_financial_institution_posted_rates"."rate_item_code" IS '牌告利率項目代碼，中文見 rate_item_name。10～24 活期類存款、30／31 定期存款、40／41 定期儲蓄存款、61 指數房貸指標利率（73 是按月調整的）、62 基準利率（75 是按月調整的）、63／64／69／70 現金卡、65／66／71／72 信用卡';
COMMENT ON COLUMN "export"."v_financial_institution_posted_rates"."term_from_days" IS '存期起日，天（來源一個月算 30 天、一年算 360 天）；沒有存期的項目是 null';
COMMENT ON COLUMN "export"."v_financial_institution_posted_rates"."term_to_days" IS '存期迄日，天；沒有存期的項目、或沒有上限時是 null';
COMMENT ON COLUMN "export"."v_financial_institution_posted_rates"."amount_tier_million_ntd" IS '大額存款的額度級距，新台幣百萬元；null 是來源的「一般」';
COMMENT ON COLUMN "export"."v_financial_institution_posted_rates"."fixed_rate_pct" IS '固定利率，年息百分比（1 = 1%）；沒有這種計息方式是 null（來源寫 00000）';
COMMENT ON COLUMN "export"."v_financial_institution_posted_rates"."floating_rate_pct" IS '機動利率，年息百分比（1 = 1%）；沒有這種計息方式是 null（來源寫 00000）';

CREATE VIEW "export"."v_monthly_new_loans_by_age" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "loan_type",
  "age_group",
  "borrower_count",
  "loan_amount_thousand_ntd",
  "average_rate_pct",
  "updated_at"
FROM "public"."monthly_new_loan_by_age";

COMMENT ON VIEW "export"."v_monthly_new_loans_by_age" IS
  '每月新增房貸、個人信貸的人數、金額、平均利率，借款人年齡別（data.gov.tw 21946、24633，金融聯合徵信中心），2012-01 起，一個（月, loan_type, age_group）一列。loan_type：mortgage 房貸、personal_loan 個人信貸。age_group：房貸 age_20_30、個人信貸 age_30_under，其他兩種相同 age_30_40、age_40_50、age_50_60、age_60_over。只算當月新撥款的案件，不含逾期、催收、呆帳；房貸含購屋和修繕，沒有年齡資料的不算，個人信貸是沒有擔保品的貸款。來源登記每 3 個月更新一次，最新一期會落後 3～6 個月。由 monthly-new-loan 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_new_loans_by_age"."borrower_count" IS '當月新增的借款人數，人';
COMMENT ON COLUMN "export"."v_monthly_new_loans_by_age"."loan_amount_thousand_ntd" IS '當月新增授信金額，新台幣千元';
COMMENT ON COLUMN "export"."v_monthly_new_loans_by_age"."average_rate_pct" IS '當月新增案件的平均利率，年息百分比（1 = 1%）';

CREATE VIEW "export"."v_monthly_new_mortgages_by_county" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "county_code",
  "county_name",
  "borrower_count",
  "loan_amount_thousand_ntd",
  "average_rate_pct",
  "updated_at"
FROM "public"."monthly_new_mortgage_by_county";

COMMENT ON VIEW "export"."v_monthly_new_mortgages_by_county" IS
  '每月新增房貸的人數、金額、平均利率，擔保品所在縣市別（data.gov.tw 21948，金融聯合徵信中心），2012-01 起，一個（月, county_code）一列。口徑同 v_monthly_new_loans_by_age 的房貸，但沒有縣市資料的不算，所以兩邊合計不同。由 monthly-new-loan 那支匯入一起寫，新鮮度看 v_monthly_new_loans_by_age。';
COMMENT ON COLUMN "export"."v_monthly_new_mortgages_by_county"."county_code" IS '來源的縣市英文字母代碼。S 是舊高雄縣，來源也標「高雄市」，2012-01～2013-09 跟 E 並存；Y 跨區是同一案有兩個以上擔保品、在不同縣市；Z 連江縣只有有案件的月份才有列';
COMMENT ON COLUMN "export"."v_monthly_new_mortgages_by_county"."borrower_count" IS '當月新增的借款人數，人';
COMMENT ON COLUMN "export"."v_monthly_new_mortgages_by_county"."loan_amount_thousand_ntd" IS '當月新增授信金額，新台幣千元';
COMMENT ON COLUMN "export"."v_monthly_new_mortgages_by_county"."average_rate_pct" IS '當月新增案件的平均利率，年息百分比（1 = 1%）';

CREATE VIEW "export"."v_bank_prepayment_penalties" AS
SELECT
  "bank_name",
  "mortgage_penalty_terms",
  "auto_loan_penalty_terms",
  "personal_loan_penalty_terms",
  "data_date",
  "updated_at"
FROM "public"."bank_prepayment_penalty";

COMMENT ON VIEW "export"."v_bank_prepayment_penalties" IS
  '各銀行消費性貸款提前清償違約金條件原文（data.gov.tw 11828，金管會銀行局，銀行公會彙整），一家銀行一列，只有現況，不定期更新。文字是來源原文，含「未承作」「無承作」（沒有這種貸款）、「未收取」。null 是來源那一格放的是別家銀行的文字（彙整時溢位），不能用：2025-09-30 版是國泰世華、台新的房貸。由 bank-prepayment-penalty 匯入寫。';
COMMENT ON COLUMN "export"."v_bank_prepayment_penalties"."bank_name" IS '來源的銀行簡稱，跟 v_financial_institution_posted_rates.institution_name 寫法不同，要對照才能接';
COMMENT ON COLUMN "export"."v_bank_prepayment_penalties"."data_date" IS '來源的資料更新年月日';

COMMIT;
