-- 進出口貿易值按 HS 類、章分（使用者 2026-12-26 決定收）：財政部統計處，2001-01 起。新表、新 view，不動既有的。
BEGIN;
SET LOCAL lock_timeout = '3s';

CREATE TABLE "public"."monthly_trade_value" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "trade_flow" TEXT NOT NULL,
    "commodity_level" TEXT NOT NULL,
    "commodity_code" TEXT NOT NULL,
    "commodity_name" TEXT NOT NULL,
    "amount_thousand_usd" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_trade_value_pkey" PRIMARY KEY ("year","month","trade_flow","commodity_level","commodity_code")
);

CREATE VIEW "export"."v_monthly_trade_values_by_commodity" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "trade_flow",
  "commodity_level",
  "commodity_code",
  "commodity_name",
  "amount_thousand_usd",
  (make_date("year", "month", 1) + INTERVAL '2 months 4 days')::date AS "estimated_announcement_date",
  "updated_at"
FROM "public"."monthly_trade_value";

COMMENT ON VIEW "export"."v_monthly_trade_values_by_commodity" IS
  '每月進出口貿易值，按國際商品統一分類（HS）分（財政部統計處，data.gov.tw 8383），一個（月份, trade_flow, commodity_level, commodity_code）一列，2001-01 起。是通關的貨，跟外銷訂單（v_monthly_export_orders，接到的訂單）不同。不同 commodity_level 不要相加：section 加 other 等於 total，chapter 是 section 的細分（來源四捨五入，會差幾千美元）。名目值、沒有季節調整。只有最新值，初步值之後會修正，不能拿來還原當時看到的數字。由 monthly-trade-value 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_trade_values_by_commodity"."trade_flow" IS 'export 出口、import 進口';
COMMENT ON COLUMN "export"."v_monthly_trade_values_by_commodity"."commodity_level" IS 'total 總計、section 類（21 個）、chapter 章（96 個）、other 來源沒有分到類的';
COMMENT ON COLUMN "export"."v_monthly_trade_values_by_commodity"."commodity_code" IS '類是 01～21（第一類～第二十一類）；章是 HS 編碼的前兩碼 01～97，沒有 77（國際保留）；總計、其他是 total、other。類和章的號碼會重複，要跟 commodity_level 一起看';
COMMENT ON COLUMN "export"."v_monthly_trade_values_by_commodity"."commodity_name" IS '來源原文，去掉前面的編號';
COMMENT ON COLUMN "export"."v_monthly_trade_values_by_commodity"."amount_thousand_usd" IS '千美元；0 是當月沒有進出口';
COMMENT ON COLUMN "export"."v_monthly_trade_values_by_commodity"."estimated_announcement_date" IS '推估公告日，不是真的公告日：資料月份後第二個月的 5 日。財政部的初步值約次月 9 日公布，分章資料哪天更新沒有紀錄，所以往後估；之後的修正不算';

COMMIT;
