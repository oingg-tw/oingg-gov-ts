-- 期交所、金融消費評議中心、勞退基金（使用者 2026-12-23 決定收）。只加不改：六張新表＋六個新 view。
-- 期交所的部位、評議中心、勞退投資類別的來源檔只有最新一期，從第一次匯入開始累積，更早的沒有。
-- etl_reader 的 SELECT 由 export schema 的 ALTER DEFAULT PRIVILEGES 自動補上。
BEGIN;
SET LOCAL lock_timeout = '3s';

-- prisma migrate diff 產生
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

CREATE TABLE "public"."quarterly_insurer_dispute" (
    "year" INTEGER NOT NULL,
    "quarter" INTEGER NOT NULL,
    "insurer_name" TEXT NOT NULL,
    "insurance_type" TEXT NOT NULL,
    "contract_count" INTEGER NOT NULL,
    "complaint_count" INTEGER NOT NULL,
    "complaint_rate_per_10k" DECIMAL(14,8) NOT NULL,
    "ombudsman_case_count" INTEGER NOT NULL,
    "ombudsman_case_rate_per_10k" DECIMAL(14,8) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quarterly_insurer_dispute_pkey" PRIMARY KEY ("year","quarter","insurer_name")
);

CREATE TABLE "public"."monthly_labor_pension_fund_return" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "ytd_return_rate_percent" DECIMAL(8,4) NOT NULL,
    "announcement_date" DATE NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_labor_pension_fund_return_pkey" PRIMARY KEY ("year","month")
);

CREATE TABLE "public"."monthly_labor_fund_sector_weight" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "category" TEXT NOT NULL,
    "labor_pension_fund_weight_percent" DECIMAL(6,2) NOT NULL,
    "labor_retirement_fund_weight_percent" DECIMAL(6,2) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_labor_fund_sector_weight_pkey" PRIMARY KEY ("year","month","category")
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

CREATE VIEW "export"."v_quarterly_insurer_disputes" AS
SELECT
  "year",
  "quarter",
  "insurer_name",
  "insurance_type",
  "contract_count",
  "complaint_count",
  "complaint_rate_per_10k",
  "ombudsman_case_count",
  "ombudsman_case_rate_per_10k",
  "updated_at"
FROM "public"."quarterly_insurer_dispute";

COMMENT ON VIEW "export"."v_quarterly_insurer_disputes" IS
  '各保險公司每季的申訴和申請評議（金融消費評議中心，data.gov.tw 11899、11903），一季一家一列，壽險、產險各約 20 家。來源只給最新一季，2026Q3 起累積，更早的沒有。各家賣的商品不同，比率不能直接當成好壞排名。由 quarterly-insurer-dispute 匯入寫。';
COMMENT ON COLUMN "export"."v_quarterly_insurer_disputes"."insurer_name" IS '公司全名，來源沒有代碼';
COMMENT ON COLUMN "export"."v_quarterly_insurer_disputes"."insurance_type" IS 'life 壽險、non_life 產險';
COMMENT ON COLUMN "export"."v_quarterly_insurer_disputes"."contract_count" IS '簽單契約總件（人）數，兩個比率的分母';
COMMENT ON COLUMN "export"."v_quarterly_insurer_disputes"."complaint_count" IS '當季申訴件數';
COMMENT ON COLUMN "export"."v_quarterly_insurer_disputes"."complaint_rate_per_10k" IS '申訴率，每一萬件契約幾件，照來源的值';
COMMENT ON COLUMN "export"."v_quarterly_insurer_disputes"."ombudsman_case_count" IS '當季申請評議件數（申訴沒解決才會申請評議）';
COMMENT ON COLUMN "export"."v_quarterly_insurer_disputes"."ombudsman_case_rate_per_10k" IS '申請評議比率，每一萬件契約幾件，照來源的值';

CREATE VIEW "export"."v_monthly_labor_pension_fund_returns" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "ytd_return_rate_percent" AS "ytd_return_rate_pct",
  "announcement_date",
  "updated_at"
FROM "public"."monthly_labor_pension_fund_return";

COMMENT ON VIEW "export"."v_monthly_labor_pension_fund_returns" IS
  '新制勞退基金的收益率（勞動部勞動基金運用局，data.gov.tw 6449），一個月一列，2012-10 起，隔月月底後公布。由 monthly-labor-pension-fund-return 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_labor_pension_fund_returns"."ytd_return_rate_pct" IS '當年 1 月累計到這個月的收益率，%（1 = 1%）；每年 1 月重新算，12 月那列就是全年。跨年要一年一年連乘';
COMMENT ON COLUMN "export"."v_monthly_labor_pension_fund_returns"."announcement_date" IS '勞動部公告日';

CREATE VIEW "export"."v_monthly_labor_fund_sector_weights" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "category",
  "labor_pension_fund_weight_percent" AS "labor_pension_fund_weight_pct",
  "labor_retirement_fund_weight_percent" AS "labor_retirement_fund_weight_pct",
  "updated_at"
FROM "public"."monthly_labor_fund_sector_weight";

COMMENT ON VIEW "export"."v_monthly_labor_fund_sector_weights" IS
  '勞退基金國內股票各投資類別的比重（勞動部勞動基金運用局，data.gov.tw 30814），一個月一類別一列。來源只給最新一個月，2026-10 起累積，更早的沒有。由 monthly-labor-fund-sector-weight 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_labor_fund_sector_weights"."category" IS '勞動部自己的分類，名稱跟證交所類股接近但不同，另有「指數股票型基金」「其他」';
COMMENT ON COLUMN "export"."v_monthly_labor_fund_sector_weights"."labor_pension_fund_weight_pct" IS '新制勞退基金，占國內股票投資的 %，各類別加總 100';
COMMENT ON COLUMN "export"."v_monthly_labor_fund_sector_weights"."labor_retirement_fund_weight_pct" IS '舊制勞退基金，同上';

COMMIT;
