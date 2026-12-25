-- 信用卡消費（使用者 2026-12-26 決定收）：聯合信用卡處理中心，持卡人角度，2014-01 起。三份檔由 monthly-credit-card-spending 匯入一起寫。
-- 新表、新 view，不動既有的。
BEGIN;
SET LOCAL lock_timeout = '3s';

CREATE TABLE "public"."monthly_credit_card_spending_by_age" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "spending_category" TEXT NOT NULL,
    "age_group" TEXT NOT NULL,
    "transaction_count" INTEGER NOT NULL,
    "amount_ntd" DECIMAL(16,0) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_credit_card_spending_by_age_pkey" PRIMARY KEY ("year","month","spending_category","age_group")
);

CREATE TABLE "public"."monthly_credit_card_spending_by_income" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "spending_category" TEXT NOT NULL,
    "income_group" TEXT NOT NULL,
    "transaction_count" INTEGER NOT NULL,
    "amount_ntd" DECIMAL(16,0) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_credit_card_spending_by_income_pkey" PRIMARY KEY ("year","month","spending_category","income_group")
);

CREATE TABLE "public"."monthly_credit_card_online_spending" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "spending_category" TEXT NOT NULL,
    "transaction_count" INTEGER NOT NULL,
    "amount_ntd" DECIMAL(16,0) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_credit_card_online_spending_pkey" PRIMARY KEY ("year","month","spending_category")
);

CREATE VIEW "export"."v_monthly_credit_card_spending_by_age" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "spending_category",
  "age_group",
  "transaction_count",
  "amount_ntd",
  (make_date("year", "month", 1) + INTERVAL '3 months 4 days')::date AS "estimated_announcement_date",
  "updated_at"
FROM "public"."monthly_credit_card_spending_by_age";

COMMENT ON VIEW "export"."v_monthly_credit_card_spending_by_age" IS
  '每月信用卡消費，持卡人年齡層別（財團法人聯合信用卡處理中心，data.gov.tw 38321），全臺，一個（月份, spending_category, age_group）一列，2014-01 起。來源沒有合計列，七類加總就是；跟 v_monthly_credit_card_spending_by_income 是同一批交易的兩種分法，不要相加。是持卡人角度的交易，不是聯卡中心「處理中心處理」的數字（那個只算它經手的，少將近一半）。只有最新值。由 monthly-credit-card-spending 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_credit_card_spending_by_age"."spending_category" IS 'food 食、clothing 衣、housing 住、transportation 行、education_recreation 文教康樂、department_store 百貨、other 其他（占三分之一以上，不要省略）。是刷卡消費的類別，不是公司的產業別';
COMMENT ON COLUMN "export"."v_monthly_credit_card_spending_by_age"."age_group" IS '每段含下限；上限不含（下一段從那個歲數「含」開始）。來源原文：age_20_under「未滿20歲」、age_20_25「20(含)-25歲」……age_75_80「75(含)-80歲」、age_80_over「80(含)歲以上」';
COMMENT ON COLUMN "export"."v_monthly_credit_card_spending_by_age"."transaction_count" IS '當月交易筆數';
COMMENT ON COLUMN "export"."v_monthly_credit_card_spending_by_age"."amount_ntd" IS '當月交易金額，新台幣元，名目值、沒有季節調整';
COMMENT ON COLUMN "export"."v_monthly_credit_card_spending_by_age"."estimated_announcement_date" IS '推估公告日，不是真的公告日：資料月份後第三個月的 5 日。來源沒有寫公布日，2026-09 的檔是 2026-11-27 換的，只看過這一次；更早年度的實際公告日沒有紀錄';

CREATE VIEW "export"."v_monthly_credit_card_spending_by_income" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "spending_category",
  "income_group",
  "transaction_count",
  "amount_ntd",
  (make_date("year", "month", 1) + INTERVAL '3 months 4 days')::date AS "estimated_announcement_date",
  "updated_at"
FROM "public"."monthly_credit_card_spending_by_income";

COMMENT ON VIEW "export"."v_monthly_credit_card_spending_by_income" IS
  '每月信用卡消費，持卡人年收入別（財團法人聯合信用卡處理中心，data.gov.tw 38316），全臺，一個（月份, spending_category, income_group）一列，2014-01 起。沒有合計列；跟 v_monthly_credit_card_spending_by_age 是同一批交易，每月每個產業的合計相同（匯入時核對）。由 monthly-credit-card-spending 匯入寫，新鮮度看 v_monthly_credit_card_spending_by_age。';
COMMENT ON COLUMN "export"."v_monthly_credit_card_spending_by_income"."spending_category" IS 'food 食、clothing 衣、housing 住、transportation 行、education_recreation 文教康樂、department_store 百貨、other 其他（占三分之一以上，不要省略）。是刷卡消費的類別，不是公司的產業別';
COMMENT ON COLUMN "export"."v_monthly_credit_card_spending_by_income"."income_group" IS '持卡人年收入，新台幣。每段含下限；上限不含（下一段從那個金額「含」開始）。來源原文：income_500k_under「未達50萬」、income_500k_750k「50(含)-75萬」……income_1750k_2000k「175(含)-200萬」、income_2000k_over「200(含)萬以上」';
COMMENT ON COLUMN "export"."v_monthly_credit_card_spending_by_income"."transaction_count" IS '當月交易筆數';
COMMENT ON COLUMN "export"."v_monthly_credit_card_spending_by_income"."amount_ntd" IS '當月交易金額，新台幣元，名目值、沒有季節調整';
COMMENT ON COLUMN "export"."v_monthly_credit_card_spending_by_income"."estimated_announcement_date" IS '推估公告日，不是真的公告日：資料月份後第三個月的 5 日。來源沒有寫公布日，2026-09 的檔是 2026-11-27 換的，只看過這一次；更早年度的實際公告日沒有紀錄';

CREATE VIEW "export"."v_monthly_credit_card_online_spending" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "spending_category",
  "transaction_count",
  "amount_ntd",
  (make_date("year", "month", 1) + INTERVAL '3 months 4 days')::date AS "estimated_announcement_date",
  "updated_at"
FROM "public"."monthly_credit_card_online_spending";

COMMENT ON VIEW "export"."v_monthly_credit_card_online_spending" IS
  '每月信用卡網路購物消費（財團法人聯合信用卡處理中心，data.gov.tw 62945），全臺，一個（月份, spending_category）一列，2014-01 起。是信用卡消費裡的一部分，不要跟另外兩個 view 相加。由 monthly-credit-card-spending 匯入寫，新鮮度看 v_monthly_credit_card_spending_by_age。';
COMMENT ON COLUMN "export"."v_monthly_credit_card_online_spending"."spending_category" IS 'food 食、clothing 衣、housing 住、transportation 行、education_recreation 文教康樂、department_store 百貨、other 其他（占三分之一以上，不要省略）。是刷卡消費的類別，不是公司的產業別';
COMMENT ON COLUMN "export"."v_monthly_credit_card_online_spending"."transaction_count" IS '當月交易筆數';
COMMENT ON COLUMN "export"."v_monthly_credit_card_online_spending"."amount_ntd" IS '當月交易金額，新台幣元，名目值、沒有季節調整';
COMMENT ON COLUMN "export"."v_monthly_credit_card_online_spending"."estimated_announcement_date" IS '推估公告日，不是真的公告日：資料月份後第三個月的 5 日。來源沒有寫公布日，2026-09 的檔是 2026-11-27 換的，只看過這一次；更早年度的實際公告日沒有紀錄';

COMMIT;
