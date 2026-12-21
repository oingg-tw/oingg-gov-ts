-- 投信投顧公會境內基金配息資料（data.gov.tw 160547）。使用者 2026-12-21 決定投信投顧公會網站在平臺登記的資料集都歸 gov
-- （之前在 oingg-fundclear-ts、只存 ETF、排程 10-30 起停，沒有 export view）。只加不改：一張新表＋一個新 view，
-- 新 job fund-distribution 寫。view 的 etl_reader SELECT 由 export schema 的 ALTER DEFAULT PRIVILEGES 自動補上。
-- 新表一開始是空的，部署後第一次匯入（排程或手動觸發）才寫進去。
BEGIN;
SET LOCAL lock_timeout = '3s';

-- prisma migrate diff 產生，加上 schema 前綴
CREATE TABLE "public"."fund_distribution" (
    "fund_tax_id" TEXT NOT NULL,
    "record_date" DATE NOT NULL,
    "fund_type_code" TEXT NOT NULL,
    "fund_name" TEXT NOT NULL,
    "distribution_currency" TEXT NOT NULL,
    "ex_dividend_date" DATE NOT NULL,
    "payment_date" DATE NOT NULL,
    "cash_distribution_per_unit" DECIMAL(14,6) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "fund_distribution_pkey" PRIMARY KEY ("fund_tax_id","record_date")
);

CREATE INDEX "fund_distribution_record_date_idx" ON "public"."fund_distribution"("record_date");

CREATE VIEW "export"."v_fund_distributions" AS
SELECT
  "record_date" AS "rights_record_date",
  "ex_dividend_date",
  "payment_date",
  "fund_tax_id",
  "fund_type_code",
  "fund_name",
  "distribution_currency",
  "cash_distribution_per_unit",
  "updated_at"
FROM "public"."fund_distribution";

COMMENT ON VIEW "export"."v_fund_distributions" IS
  '境內基金配息（data.gov.tw 160547，投信投顧公會，平臺登記機關金管會證期局），全體境內基金含 ETF，一檔基金一個配息基準日一列。來源只放約最近一個月的配息基準日，歷史從 2026-12-21 那份檔（配息基準日 2026-10-30）起累積，之前的沒有。fund_tax_id、fund_type_code 同 v_fund_profiles。由 fund-distribution 匯入寫。';
COMMENT ON COLUMN "export"."v_fund_distributions"."rights_record_date" IS '配息基準日（欄名同 mops v_etf_distributions，數據中台 12-21 定）';
COMMENT ON COLUMN "export"."v_fund_distributions"."payment_date" IS '收益分配發放日';
COMMENT ON COLUMN "export"."v_fund_distributions"."distribution_currency" IS '配息幣別，ISO 4217；可能跟計價幣別（v_fund_profiles.denomination_currency）不同';
COMMENT ON COLUMN "export"."v_fund_distributions"."cash_distribution_per_unit" IS '每單位分派金額，以 distribution_currency 計；來源寫 0 的照存 0';

COMMIT;
