-- 外銷訂單分產品別（2026-12-26 使用者同意收，AI 選股實驗室要的）：經濟部 11 類各一個檔，由 monthly-export-order 匯入一起寫。
-- 新表、新 view，不動既有的。表留修正前後的版本：值變了多一列，不覆寫。
--   v_monthly_export_orders_by_product：每月每類一列，最新值
--   v_monthly_export_orders_by_product_versions：每個版本一列
BEGIN;
SET LOCAL lock_timeout = '3s';

CREATE TABLE "public"."monthly_export_order_by_product_version" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "product_code" TEXT NOT NULL,
    "product_name" TEXT NOT NULL,
    "amount_million_usd" INTEGER,
    "first_seen_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_export_order_by_product_version_pkey" PRIMARY KEY ("year","month","product_code","first_seen_at")
);

CREATE VIEW "export"."v_monthly_export_orders_by_product" AS
WITH latest AS (
  SELECT DISTINCT ON ("year", "month", "product_code")
    "year", "month", "product_code", "product_name", "amount_million_usd", "updated_at"
  FROM "public"."monthly_export_order_by_product_version"
  ORDER BY "year", "month", "product_code", "first_seen_at" DESC
)
SELECT
  make_date(t."year", t."month", 1) AS "year_month",
  t."product_code",
  t."product_name",
  t."amount_million_usd",
  round((t."amount_million_usd"::numeric / p."amount_million_usd" - 1) * 100, 2) AS "yoy_change_pct",
  (make_date(t."year", t."month", 1) + INTERVAL '2 months 4 days')::date AS "estimated_announcement_date",
  t."updated_at"
FROM latest t
LEFT JOIN latest p ON p."year" = t."year" - 1 AND p."month" = t."month" AND p."product_code" = t."product_code";

COMMENT ON VIEW "export"."v_monthly_export_orders_by_product" IS
  '外銷訂單分產品別金額（經濟部統計處，data.gov.tw 上 11 個資料集），一個（月份, product_code）一列，1984-01 起。最新值，是修正後的；修正前的版本看 v_monthly_export_orders_by_product_versions。名目值、沒有季節調整。11 類加起來比 v_monthly_export_orders 的總額少（1984-01 占 61%、2026-11 占 94%），差額是經濟部沒有放金額檔的「其他」。各類涵蓋的產品有沒有改過定義，2026-12-26 查不到經濟部的公開說明。由 monthly-export-order 匯入寫，新鮮度看 v_monthly_export_orders。';
COMMENT ON COLUMN "export"."v_monthly_export_orders_by_product"."product_code" IS '經濟部的兩碼貨品代碼：03 化學品、04 塑膠橡膠及其製品、07 紡織品、10 基本金屬及其製品、11 電子產品、12 機械、13 電機產品、14 資訊與通信產品、16 運輸工具及其設備、17 光學器材、20 礦產品';
COMMENT ON COLUMN "export"."v_monthly_export_orders_by_product"."product_name" IS '貨品別，經濟部原文';
COMMENT ON COLUMN "export"."v_monthly_export_orders_by_product"."amount_million_usd" IS '百萬美元，來源只到整數；null 是經濟部還沒單獨編這一類（只有礦產品，2014-04 才開始，來源填 0）';
COMMENT ON COLUMN "export"."v_monthly_export_orders_by_product"."yoy_change_pct" IS '跟去年同月比，%（1 = 1%）。來源沒有，gov 用取整數的最新金額算；早年金額小的類別誤差較大。沒有前一年同月的值是 null（1984 年，和礦產品 2015-03 以前）';
COMMENT ON COLUMN "export"."v_monthly_export_orders_by_product"."estimated_announcement_date" IS '推估公告日，不是真的公告日：資料月份後第二個月的 5 日。官方平常次月 20～23 日公布，1 月的資料遇春節會延後，2026 年到 3 月 4 日才公布；更早年度的實際公告日沒有紀錄。是第一次公布的日子，之後的修正不算';

CREATE VIEW "export"."v_monthly_export_orders_by_product_versions" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "product_code",
  "product_name",
  "amount_million_usd",
  "first_seen_at",
  "updated_at"
FROM "public"."monthly_export_order_by_product_version";

COMMENT ON VIEW "export"."v_monthly_export_orders_by_product_versions" IS
  '外銷訂單分產品別金額的每個版本：同一個（月份, product_code）經濟部修正一次就多一列，舊的留著。2026-12-26 開始收，更早的修正沒有紀錄。最新值看 v_monthly_export_orders_by_product。';
COMMENT ON COLUMN "export"."v_monthly_export_orders_by_product_versions"."first_seen_at" IS 'gov 第一次抓到這個值的時間，不是公布日，也不是可知悉日：每週二抓一次，可能比公布晚幾天。第一批全部是開始收的那天（2026-12-26），包含 1984-01 起的整段歷史，那之前的修正看不到';

COMMIT;
