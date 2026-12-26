-- 三份行業銷售資料（使用者 2026-12-26 決定收）：營利事業銷售額（財政部）、電子發票消費（財政部）、批發零售餐飲營業額（經濟部）。
-- 新表、新 view，不動既有的。行業的欄名前面寫明是哪一套分類（數據中台 2026-12-26 定）。
BEGIN;
SET LOCAL lock_timeout = '3s';

CREATE TABLE "public"."monthly_business_sales" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "tax_industry_level" TEXT NOT NULL,
    "tax_industry_code" TEXT NOT NULL,
    "classification_version" INTEGER NOT NULL,
    "tax_industry_name" TEXT NOT NULL,
    "business_count" INTEGER NOT NULL,
    "sales_amount_thousand_ntd" DECIMAL(16,0),
    "is_suppressed" BOOLEAN NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_business_sales_pkey" PRIMARY KEY ("year","month","tax_industry_level","tax_industry_code")
);

CREATE TABLE "public"."monthly_einvoice_sales" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "county_code" TEXT NOT NULL,
    "einvoice_industry_name" TEXT NOT NULL,
    "uses_carrier" BOOLEAN NOT NULL,
    "county_name" TEXT NOT NULL,
    "invoice_count" INTEGER NOT NULL,
    "invoice_amount_ntd" DECIMAL(16,0) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_einvoice_sales_pkey" PRIMARY KEY ("year","month","county_code","einvoice_industry_name","uses_carrier")
);

CREATE TABLE "public"."monthly_wholesale_retail_food_sales" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "standard_industry_code" TEXT NOT NULL,
    "standard_industry_name" TEXT NOT NULL,
    "sales_amount_thousand_ntd" DECIMAL(16,0) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_wholesale_retail_food_sales_pkey" PRIMARY KEY ("year","month","standard_industry_code")
);

-- 兩個月都到齊才有一列
CREATE VIEW "export"."v_bimonthly_business_sales_by_industry" AS
SELECT
  make_date("year", max("month") - 1, 1) AS "period_start",
  "tax_industry_level",
  "tax_industry_code",
  (array_agg("tax_industry_name" ORDER BY "month" DESC))[1] AS "tax_industry_name",
  max("classification_version") AS "classification_version",
  (array_agg("business_count" ORDER BY "month" DESC))[1] AS "business_count",
  CASE WHEN bool_or("is_suppressed") THEN NULL ELSE sum("sales_amount_thousand_ntd") END AS "sales_amount_thousand_ntd",
  bool_or("is_suppressed") AS "is_suppressed",
  (make_date("year", max("month") - 1, 1) + INTERVAL '4 months 4 days')::date AS "estimated_announcement_date",
  max("updated_at") AS "updated_at"
FROM "public"."monthly_business_sales"
GROUP BY "year", ("month" + 1) / 2, "tax_industry_level", "tax_industry_code"
HAVING count(*) = 2;

COMMENT ON VIEW "export"."v_bimonthly_business_sales_by_industry" IS
  '全國營利事業的家數和銷售額，按稅務行業標準分類分（財政部統計處，data.gov.tw 8468、90558、161861），兩個月一期，一個（period_start, tax_industry_level, tax_industry_code）一列，2013-01 起。營業稅兩個月報一次，來源單月的數字不完整，所以直接給兩個月合計。包含沒有上市的公司，是申報營業稅的銷售額，跟上市公司的合併營收口徑不同（海外子公司不算、同集團互相開發票會重複算）。不同層級不要相加：section 加起來等於 total。由 bimonthly-business-sales 匯入寫。';
COMMENT ON COLUMN "export"."v_bimonthly_business_sales_by_industry"."period_start" IS '這一期的第一個月，1 月＝1、2 月合計';
COMMENT ON COLUMN "export"."v_bimonthly_business_sales_by_industry"."tax_industry_level" IS 'total 總計、section 大類（A～X）、division 中類（2 碼，批發 45-46、零售 47-48）、group 小類（3 碼）';
COMMENT ON COLUMN "export"."v_bimonthly_business_sales_by_industry"."tax_industry_code" IS '稅務行業標準分類的代碼，不是證交所的類股；要跟 classification_version 一起看';
COMMENT ON COLUMN "export"."v_bimonthly_business_sales_by_industry"."classification_version" IS '稅務行業標準分類第幾次修訂：7 是 2013～2017、8 是 2018～2022、9 是 2023 起。改版後同一個代碼的範圍可能不同，不能直接相接';
COMMENT ON COLUMN "export"."v_bimonthly_business_sales_by_industry"."business_count" IS '期末（第二個月）的家數';
COMMENT ON COLUMN "export"."v_bimonthly_business_sales_by_industry"."sales_amount_thousand_ntd" IS '兩個月合計，新台幣千元，名目值；可能是負的（退貨、折讓）；null 是來源不公開，見 is_suppressed';
COMMENT ON COLUMN "export"."v_bimonthly_business_sales_by_industry"."is_suppressed" IS 'true 是來源因家數太少不公開（兩個月裡有一個月不公開就算）';
COMMENT ON COLUMN "export"."v_bimonthly_business_sales_by_industry"."estimated_announcement_date" IS '推估公告日，不是真的公告日：這一期第一個月後第四個月的 5 日（9、10 月的資料是隔年 1 月 5 日）。來源沒有寫公布日，2026-12-26 看到的最新一期是 2026-09、10 月';

CREATE VIEW "export"."v_monthly_einvoice_sales_by_county" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "county_code",
  "county_name",
  "einvoice_industry_name",
  "uses_carrier",
  "invoice_count",
  "invoice_amount_ntd",
  (make_date("year", "month", 1) + INTERVAL '3 months 4 days')::date AS "estimated_announcement_date",
  "updated_at"
FROM "public"."monthly_einvoice_sales";

COMMENT ON VIEW "export"."v_monthly_einvoice_sales_by_county" IS
  '消費通路電子發票的張數和金額，按縣市、行業、有沒有用載具分（財政部，data.gov.tw 24826），一個（月份, county_code, einvoice_industry_name, uses_carrier）一列，2023-01 起。沒有合計列。只算電子發票，傳統紙本發票和免用發票的小店不在內；來源沒有說明是不是只有賣給個人的。由 monthly-einvoice-sales 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_einvoice_sales_by_county"."county_code" IS '縣市的英文字母代碼，跟 v_monthly_new_mortgages_by_county 相同';
COMMENT ON COLUMN "export"."v_monthly_einvoice_sales_by_county"."einvoice_industry_name" IS '來源原文，沒有代碼。大多跟稅務行業中類同名，但有幾個名稱不同（例如批發業、零售業），不能直接跟另外兩支行業資料接；「（來源空白）」是來源沒有寫行業';
COMMENT ON COLUMN "export"."v_monthly_einvoice_sales_by_county"."uses_carrier" IS 'true 使用載具（手機條碼、會員卡等）、false 無載具';
COMMENT ON COLUMN "export"."v_monthly_einvoice_sales_by_county"."invoice_amount_ntd" IS '新台幣元，名目值';
COMMENT ON COLUMN "export"."v_monthly_einvoice_sales_by_county"."estimated_announcement_date" IS '推估公告日，不是真的公告日：資料月份後第三個月的 5 日。來源沒有寫公布日，2026-12-26 看到的最新一期是 2026-10';

CREATE VIEW "export"."v_monthly_wholesale_retail_food_sales" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "standard_industry_code",
  "standard_industry_name",
  "sales_amount_thousand_ntd",
  (make_date("year", "month", 1) + INTERVAL '2 months 4 days')::date AS "estimated_announcement_date",
  "updated_at"
FROM "public"."monthly_wholesale_retail_food_sales";

COMMENT ON VIEW "export"."v_monthly_wholesale_retail_food_sales" IS
  '批發、零售、餐飲各行業的每月營業額（經濟部統計處，data.gov.tw 6842），一個（月份, standard_industry_code）一列，1999-01 起，電子購物及郵購業從 2010-01 起。名目值、沒有季節調整。只有最新值，之後可能修正。由 monthly-wholesale-retail-food-sales 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_wholesale_retail_food_sales"."standard_industry_code" IS '主計總處行業統計分類的代碼，不是證交所的類股；來源沒有寫是第幾次修訂。有三層：45_46 批發業、47_48 零售業、56 餐飲業是合計，3 碼是底下的細項，4 碼再細分（4711 百貨公司、4712 超級市場、4713 便利商店、4714 量販、4871 電子購物），不同層不能相加';
COMMENT ON COLUMN "export"."v_monthly_wholesale_retail_food_sales"."sales_amount_thousand_ntd" IS '新台幣千元';
COMMENT ON COLUMN "export"."v_monthly_wholesale_retail_food_sales"."estimated_announcement_date" IS '推估公告日，不是真的公告日：資料月份後第二個月的 5 日。2026-11 的檔是 2026-12-23 換的，只看過這一次；更早年度的實際公告日沒有紀錄';

COMMIT;
