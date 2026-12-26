-- 期交所三支從 oingg-taifex-ts 收回 gov（使用者 2026-12-26 定：只收三支，不值得獨立一個專案）。
-- 表和 view 跟 20261223080000 建的一模一樣；歷史由 daily 匯入和 oingg-taifex-ts 的匯出檔補。
BEGIN;
SET LOCAL lock_timeout = '3s';

CREATE TABLE "public"."daily_futures_institutional_position" (
    "trade_date" DATE NOT NULL,
    "product_name" TEXT NOT NULL,
    "investor_type" TEXT NOT NULL,
    "long_trade_contracts" INTEGER NOT NULL,
    "long_trade_amount_thousand_ntd" DECIMAL(14,0) NOT NULL,
    "short_trade_contracts" INTEGER NOT NULL,
    "short_trade_amount_thousand_ntd" DECIMAL(14,0) NOT NULL,
    "long_open_interest_contracts" INTEGER NOT NULL,
    "long_open_interest_amount_thousand_ntd" DECIMAL(14,0) NOT NULL,
    "short_open_interest_contracts" INTEGER NOT NULL,
    "short_open_interest_amount_thousand_ntd" DECIMAL(14,0) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "daily_futures_institutional_position_pkey" PRIMARY KEY ("trade_date","product_name","investor_type")
);

CREATE TABLE "public"."daily_futures_large_trader_position" (
    "trade_date" DATE NOT NULL,
    "contract_code" TEXT NOT NULL,
    "expiry_code" TEXT NOT NULL,
    "trader_type" TEXT NOT NULL,
    "contract_name" TEXT NOT NULL,
    "top5_long_contracts" INTEGER,
    "top5_short_contracts" INTEGER,
    "top10_long_contracts" INTEGER,
    "top10_short_contracts" INTEGER,
    "total_open_interest_contracts" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "daily_futures_large_trader_position_pkey" PRIMARY KEY ("trade_date","contract_code","expiry_code","trader_type")
);

CREATE TABLE "public"."daily_taiex_option_put_call_ratio" (
    "trade_date" DATE NOT NULL,
    "put_volume_contracts" INTEGER NOT NULL,
    "call_volume_contracts" INTEGER NOT NULL,
    "put_call_volume_ratio_percent" DECIMAL(8,2) NOT NULL,
    "put_open_interest_contracts" INTEGER NOT NULL,
    "call_open_interest_contracts" INTEGER NOT NULL,
    "put_call_open_interest_ratio_percent" DECIMAL(8,2) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "daily_taiex_option_put_call_ratio_pkey" PRIMARY KEY ("trade_date")
);

CREATE VIEW "export"."v_daily_futures_institutional_positions" AS
SELECT
  "trade_date",
  "product_name",
  "investor_type",
  "long_trade_contracts",
  "long_trade_amount_thousand_ntd",
  "short_trade_contracts",
  "short_trade_amount_thousand_ntd",
  "long_open_interest_contracts",
  "long_open_interest_amount_thousand_ntd",
  "short_open_interest_contracts",
  "short_open_interest_amount_thousand_ntd",
  "updated_at"
FROM "public"."daily_futures_institutional_position";

COMMENT ON VIEW "export"."v_daily_futures_institutional_positions" IS
  '三大法人在各期貨商品的交易量和未平倉部位（期交所，data.gov.tw 11596），一個（交易日, product_name, investor_type）一列。來源只給最新一個交易日，2026-12-22 起累積，更早的沒有。淨額＝多減空，要用自己算。金額是契約金額（名目），不是保證金。由 daily-futures-institutional-position 匯入寫。';
COMMENT ON COLUMN "export"."v_daily_futures_institutional_positions"."product_name" IS '期交所的商品名稱，例「臺股期貨」「小型臺指期貨」「微型臺指期貨」；來源沒有代碼。「股票期貨」「ETF期貨」是全部個股、ETF 契約合計';
COMMENT ON COLUMN "export"."v_daily_futures_institutional_positions"."investor_type" IS 'dealer 自營商、investment_trust 投信、foreign_and_mainland 外資及陸資';
COMMENT ON COLUMN "export"."v_daily_futures_institutional_positions"."long_trade_contracts" IS '當天多方交易口數';
COMMENT ON COLUMN "export"."v_daily_futures_institutional_positions"."short_trade_contracts" IS '當天空方交易口數';
COMMENT ON COLUMN "export"."v_daily_futures_institutional_positions"."long_open_interest_contracts" IS '收盤後多方未平倉口數';
COMMENT ON COLUMN "export"."v_daily_futures_institutional_positions"."short_open_interest_contracts" IS '收盤後空方未平倉口數';

CREATE VIEW "export"."v_daily_futures_large_trader_positions" AS
SELECT
  "trade_date",
  "contract_code",
  "contract_name",
  CASE "expiry_code" WHEN '666666' THEN 'weekly_total' WHEN '999912' THEN 'all_months_total' ELSE 'month' END AS "expiry_scope",
  CASE WHEN "expiry_code" NOT IN ('666666', '999912') THEN to_date("expiry_code", 'YYYYMM') END AS "expiry_month",
  "trader_type",
  "top5_long_contracts",
  "top5_short_contracts",
  "top10_long_contracts",
  "top10_short_contracts",
  "total_open_interest_contracts",
  "updated_at"
FROM "public"."daily_futures_large_trader_position";

COMMENT ON VIEW "export"."v_daily_futures_large_trader_positions" IS
  '期貨前五大、前十大交易人的未沖銷部位（期交所，data.gov.tw 11337），一個（交易日, contract_code, expiry_scope, expiry_month, trader_type）一列，含個股期貨，一天約 1,400 列。來源只給最新一個交易日，2026-12-22 起累積，更早的沒有。最後結算日的部位不含當月到期的契約。由 daily-futures-large-trader-position 匯入寫。';
COMMENT ON COLUMN "export"."v_daily_futures_large_trader_positions"."contract_code" IS '期交所契約代碼，例 TX。TX 是臺股期貨＋小型÷4＋微型÷20，TE 是電子期貨＋小型÷8，TF 是金融期貨＋小型÷4';
COMMENT ON COLUMN "export"."v_daily_futures_large_trader_positions"."expiry_scope" IS 'month 單一到期月份、weekly_total 週契約合計、all_months_total 所有契約合計（已經含各月份和週契約，不要再相加）';
COMMENT ON COLUMN "export"."v_daily_futures_large_trader_positions"."expiry_month" IS '到期月份的第一天，只有 expiry_scope = month 有值，其他是 null';
COMMENT ON COLUMN "export"."v_daily_futures_large_trader_positions"."trader_type" IS 'all 全部大額交易人、specific_institution 其中的特定法人（含在 all 裡，不要相加）';
COMMENT ON COLUMN "export"."v_daily_futures_large_trader_positions"."total_open_interest_contracts" IS '全市場未沖銷部位，算占比的分母；同一契約同一到期月份兩種 trader_type 的值相同';

CREATE VIEW "export"."v_daily_taiex_option_put_call_ratios" AS
SELECT
  "trade_date",
  "put_volume_contracts",
  "call_volume_contracts",
  "put_call_volume_ratio_percent" AS "put_call_volume_ratio_pct",
  "put_open_interest_contracts",
  "call_open_interest_contracts",
  "put_call_open_interest_ratio_percent" AS "put_call_open_interest_ratio_pct",
  "updated_at"
FROM "public"."daily_taiex_option_put_call_ratio";

COMMENT ON VIEW "export"."v_daily_taiex_option_put_call_ratios" IS
  '臺指選擇權賣權對買權的比率（期交所，data.gov.tw 11322），一個交易日一列，2026-11-23 起累積（來源只給最近約一個月）。由 daily-taiex-option-put-call-ratio 匯入寫。';
COMMENT ON COLUMN "export"."v_daily_taiex_option_put_call_ratios"."put_call_volume_ratio_pct" IS '賣權成交量 ÷ 買權成交量，%（100 = 一樣多）';
COMMENT ON COLUMN "export"."v_daily_taiex_option_put_call_ratios"."put_call_open_interest_ratio_pct" IS '賣權未平倉量 ÷ 買權未平倉量，%（100 = 一樣多）';

COMMIT;
