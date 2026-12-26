-- TAIBIR 短期票券每日利率（使用者 2026-12-26 決定收）：集保結算所。新表、新 view，不動既有的。
BEGIN;
SET LOCAL lock_timeout = '3s';

CREATE TABLE "public"."daily_taibir_rate" (
    "trade_date" DATE NOT NULL,
    "market_type" TEXT NOT NULL,
    "term_days" INTEGER NOT NULL,
    "rate_percent" DECIMAL(8,4) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "daily_taibir_rate_pkey" PRIMARY KEY ("trade_date","market_type","term_days")
);

CREATE VIEW "export"."v_daily_taibir_rates" AS
SELECT
  "trade_date",
  "market_type",
  "term_days",
  "rate_percent" AS "rate_pct",
  "updated_at"
FROM "public"."daily_taibir_rate";

COMMENT ON VIEW "export"."v_daily_taibir_rates" IS
  'TAIBIR（臺灣短期票券指標利率）每日定盤利率（集保結算所，data.gov.tw 11473、11474），一個（trade_date, market_type, term_days）一列。資料從 2026-11-13 起，更早的來源沒有留（來源只有最近 30 個交易日）。是各家報價算出來的定盤利率，不是成交價；跟 v_monthly_money_market_rates（央行，月平均）來源不同，數字不會一樣。由 daily-taibir-rate 匯入寫。';
COMMENT ON COLUMN "export"."v_daily_taibir_rates"."trade_date" IS '資料日期。當天幾點公布不確定，回測請當成下一個交易日才知道';
COMMENT ON COLUMN "export"."v_daily_taibir_rates"."market_type" IS 'primary 初級發行（TAIBIR 01）、secondary 次級買賣（TAIBIR 02）';
COMMENT ON COLUMN "export"."v_daily_taibir_rates"."term_days" IS '天期：10、20、30、60、90、120、150、180、365';
COMMENT ON COLUMN "export"."v_daily_taibir_rates"."rate_pct" IS '年息百分比（1 = 1%）';

COMMIT;
