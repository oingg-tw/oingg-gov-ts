-- 總經歷史七份（使用者 2026-12-22 決定全部補，給回測用）。只加不改：七張新表＋七個新 view。
--   monthly_business_cycle_component：國發會景氣指標的構成項目，跟景氣指標同一份 ZIP（data.gov.tw 6099）
--   monthly_purchasing_managers_index：採購經理人指數（6100）
--   monthly_export_order：外銷訂單金額（6845）
--   monthly_effective_exchange_rate、monthly_usd_exchange_rate：國際清算銀行 BIS
--   daily_us_treasury_yield_10y：美國財政部；daily_wti_crude_oil_price：美國能源資訊署
-- view 名、欄名數據中台 12-23 核過。etl_reader 的 SELECT 由 export schema 的 ALTER DEFAULT PRIVILEGES 自動補上。
-- 新表一開始是空的，部署後第一次匯入（排程或手動觸發）才寫進去。
BEGIN;
SET LOCAL lock_timeout = '3s';

-- prisma migrate diff 產生
CREATE TABLE "public"."monthly_business_cycle_component" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "export_order_diffusion_index" DECIMAL(8,4),
    "m1b_amount_million_ntd" DECIMAL(18,4),
    "avg_taiex" DECIMAL(14,6),
    "net_accession_rate_percent" DECIMAL(8,4),
    "building_starts_floor_area_thousand_sqm" DECIMAL(14,6),
    "semiconductor_equipment_imports_million_ntd" DECIMAL(18,4),
    "industrial_production_index" DECIMAL(10,4),
    "electricity_consumption_billion_kwh" DECIMAL(10,4),
    "manufacturing_sales_volume_index" DECIMAL(10,4),
    "wholesale_retail_food_services_sales_billion_ntd" DECIMAL(16,6),
    "overtime_hours" DECIMAL(8,4),
    "exports_billion_ntd" DECIMAL(14,4),
    "machinery_electrical_imports_billion_ntd" DECIMAL(14,4),
    "unemployment_rate_percent" DECIMAL(8,4),
    "manufacturing_unit_labor_cost_index" DECIMAL(10,4),
    "five_major_bank_new_loan_rate_percent" DECIMAL(8,4),
    "loans_and_investments_billion_ntd" DECIMAL(14,4),
    "manufacturing_inventories_thousand_ntd" DECIMAL(18,4),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_business_cycle_component_pkey" PRIMARY KEY ("year","month")
);

CREATE TABLE "public"."monthly_purchasing_managers_index" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "manufacturing_pmi" DECIMAL(6,2) NOT NULL,
    "non_manufacturing_nmi" DECIMAL(6,2),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_purchasing_managers_index_pkey" PRIMARY KEY ("year","month")
);

CREATE TABLE "public"."monthly_export_order" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "amount_million_usd" INTEGER NOT NULL,
    "amount_million_ntd" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_export_order_pkey" PRIMARY KEY ("year","month")
);

CREATE TABLE "public"."monthly_effective_exchange_rate" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "real_broad_index" DECIMAL(10,4) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_effective_exchange_rate_pkey" PRIMARY KEY ("year","month")
);

CREATE TABLE "public"."monthly_usd_exchange_rate" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "currency_code" TEXT NOT NULL,
    "avg_units_per_usd" DECIMAL(16,6) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_usd_exchange_rate_pkey" PRIMARY KEY ("year","month","currency_code")
);

CREATE TABLE "public"."daily_us_treasury_yield_10y" (
    "trade_date" DATE NOT NULL,
    "yield_rate_percent" DECIMAL(8,4) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "daily_us_treasury_yield_10y_pkey" PRIMARY KEY ("trade_date")
);

CREATE TABLE "public"."daily_wti_crude_oil_price" (
    "trade_date" DATE NOT NULL,
    "price_usd_per_barrel" DECIMAL(10,4) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "daily_wti_crude_oil_price_pkey" PRIMARY KEY ("trade_date")
);

CREATE VIEW "export"."v_monthly_business_cycle_components" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "export_order_diffusion_index",
  "m1b_amount_million_ntd",
  "avg_taiex",
  "net_accession_rate_percent" AS "net_accession_rate_pct",
  "building_starts_floor_area_thousand_sqm",
  "semiconductor_equipment_imports_million_ntd",
  "industrial_production_index",
  "electricity_consumption_billion_kwh",
  "manufacturing_sales_volume_index",
  "wholesale_retail_food_services_sales_billion_ntd",
  "overtime_hours",
  "exports_billion_ntd",
  "machinery_electrical_imports_billion_ntd",
  "unemployment_rate_percent" AS "unemployment_rate_pct",
  "manufacturing_unit_labor_cost_index",
  "five_major_bank_new_loan_rate_percent" AS "five_major_bank_new_loan_rate_pct",
  "loans_and_investments_billion_ntd",
  "manufacturing_inventories_thousand_ntd",
  "updated_at"
FROM "public"."monthly_business_cycle_component";

COMMENT ON VIEW "export"."v_monthly_business_cycle_components" IS
  '國發會領先、同時、落後指標的構成項目（data.gov.tw 6099 的 ZIP），一個月一列，1982-01 起。全部是檔案給的原始值：金額是名目值、沒有季節調整，國發會算綜合指數時用的是另外平減、季調過的序列，這裡沒有。各欄起始年不同，還沒開始或還沒公布的月份是 null。每次只看得到最新修正值，來源會回頭改前一兩個月。2024-03 換過構成項目，整段歷史是現在這一組。由 monthly-business-cycle-indicator 那支匯入一起寫，新鮮度看 v_monthly_business_cycle_indicators。';
COMMENT ON COLUMN "export"."v_monthly_business_cycle_components"."export_order_diffusion_index" IS '外銷訂單動向指數，以家數計（50 是增減的分界），不是金額；2000-01 起。金額看 v_monthly_export_orders';
COMMENT ON COLUMN "export"."v_monthly_business_cycle_components"."m1b_amount_million_ntd" IS '貨幣總計數 M1B 日平均，名目，新台幣百萬元；1982-01 起。1987-05 起跟 v_monthly_monetary_aggregates 相同';
COMMENT ON COLUMN "export"."v_monthly_business_cycle_components"."avg_taiex" IS '加權股價指數月平均；1982-01 起';
COMMENT ON COLUMN "export"."v_monthly_business_cycle_components"."net_accession_rate_pct" IS '工業及服務業受僱員工淨進入率，百分比；1982-01 起，比其他欄晚一個月公布';
COMMENT ON COLUMN "export"."v_monthly_business_cycle_components"."building_starts_floor_area_thousand_sqm" IS '建築物開工樓地板面積（住宅、商業辦公、工業倉儲），千平方公尺；2009-01 起';
COMMENT ON COLUMN "export"."v_monthly_business_cycle_components"."semiconductor_equipment_imports_million_ntd" IS '半導體設備進口值，名目，新台幣百萬元；2001-01 起';
COMMENT ON COLUMN "export"."v_monthly_business_cycle_components"."industrial_production_index" IS '工業生產指數，2021 年＝100；1996-01 起。來源換基期時整欄會改';
COMMENT ON COLUMN "export"."v_monthly_business_cycle_components"."electricity_consumption_billion_kwh" IS '電力（企業）總用電量，十億度；1982-01 起，比其他欄晚一個月公布';
COMMENT ON COLUMN "export"."v_monthly_business_cycle_components"."manufacturing_sales_volume_index" IS '製造業銷售量指數，2021 年＝100；1982-01 起，比其他欄晚一個月公布。來源換基期時整欄會改';
COMMENT ON COLUMN "export"."v_monthly_business_cycle_components"."wholesale_retail_food_services_sales_billion_ntd" IS '批發、零售及餐飲業營業額，名目，新台幣十億元；1999-01 起';
COMMENT ON COLUMN "export"."v_monthly_business_cycle_components"."overtime_hours" IS '工業及服務業每人每月加班工時，小時；1982-01 起，比其他欄晚一個月公布';
COMMENT ON COLUMN "export"."v_monthly_business_cycle_components"."exports_billion_ntd" IS '海關出口值，名目，新台幣十億元；1982-01 起';
COMMENT ON COLUMN "export"."v_monthly_business_cycle_components"."machinery_electrical_imports_billion_ntd" IS '機械及電機設備進口值，名目，新台幣十億元；1988-01 起';
COMMENT ON COLUMN "export"."v_monthly_business_cycle_components"."unemployment_rate_pct" IS '失業率，百分比，沒有季節調整；1982-01 起';
COMMENT ON COLUMN "export"."v_monthly_business_cycle_components"."manufacturing_unit_labor_cost_index" IS '製造業單位產出勞動成本指數，2021 年＝100；1982-01 起，比其他欄晚一個月公布。來源換基期時整欄會改';
COMMENT ON COLUMN "export"."v_monthly_business_cycle_components"."five_major_bank_new_loan_rate_pct" IS '五大銀行新承做放款平均利率，年息百分比（1 = 1%）；1994-07 起';
COMMENT ON COLUMN "export"."v_monthly_business_cycle_components"."loans_and_investments_billion_ntd" IS '全體金融機構放款與投資，名目，新台幣十億元；1988-01 起';
COMMENT ON COLUMN "export"."v_monthly_business_cycle_components"."manufacturing_inventories_thousand_ntd" IS '製造業存貨價值，名目，新台幣千元；1982-01 起，比其他欄晚一個月公布';

CREATE VIEW "export"."v_monthly_purchasing_managers_indices" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "manufacturing_pmi",
  "non_manufacturing_nmi",
  "updated_at"
FROM "public"."monthly_purchasing_managers_index";

COMMENT ON VIEW "export"."v_monthly_purchasing_managers_indices" IS
  '臺灣採購經理人指數（data.gov.tw 6100，國家發展委員會），一個月一列，2012-07 起。50 以上是擴張、以下是緊縮。由 monthly-purchasing-managers-index 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_purchasing_managers_indices"."manufacturing_pmi" IS '製造業採購經理人指數（PMI）';
COMMENT ON COLUMN "export"."v_monthly_purchasing_managers_indices"."non_manufacturing_nmi" IS '非製造業經理人指數（NMI）；還沒開始編的月份是 null';

CREATE VIEW "export"."v_monthly_export_orders" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "amount_million_usd",
  "amount_million_ntd",
  "updated_at"
FROM "public"."monthly_export_order";

COMMENT ON VIEW "export"."v_monthly_export_orders" IS
  '外銷訂單金額（data.gov.tw 6845，經濟部統計處），一個月一列，1984-01 起，每月 20～23 日公布上個月。名目值、沒有季節調整。由 monthly-export-order 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_export_orders"."amount_million_usd" IS '百萬美元';
COMMENT ON COLUMN "export"."v_monthly_export_orders"."amount_million_ntd" IS '新台幣百萬元；來源單位是億元，所以後兩位一定是 0';

CREATE VIEW "export"."v_monthly_effective_exchange_rates" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "real_broad_index",
  "updated_at"
FROM "public"."monthly_effective_exchange_rate";

COMMENT ON VIEW "export"."v_monthly_effective_exchange_rates" IS
  '新台幣有效匯率指數（國際清算銀行 BIS 的 WS_EER），一個月一列，1994-01 起。請標示 BIS 為來源；放進付費產品時不能因為這份資料多收費。權重和物價修正時舊月份會改。由 monthly-exchange-rate 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_effective_exchange_rates"."real_broad_index" IS '實質有效匯率指數，廣義一籃子（64 個經濟體），2020 年平均＝100；上升是新台幣相對升值';

CREATE VIEW "export"."v_monthly_usd_exchange_rates" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "currency_code",
  "avg_units_per_usd",
  "updated_at"
FROM "public"."monthly_usd_exchange_rate";

COMMENT ON VIEW "export"."v_monthly_usd_exchange_rates" IS
  '各幣別對美元匯率的月平均（國際清算銀行 BIS 的 WS_XRU），一個（月, currency_code）一列。新台幣對其他貨幣用兩列相除，例：一日圓兌多少新台幣＝TWD 的值 ÷ JPY 的值。請標示 BIS 為來源；放進付費產品時不能因為這份資料多收費。由 monthly-exchange-rate 匯入一起寫，新鮮度看 v_monthly_effective_exchange_rates。';
COMMENT ON COLUMN "export"."v_monthly_usd_exchange_rates"."currency_code" IS 'ISO 4217：TWD（1983-10 起）、JPY、CNY（1957-01 起）、EUR（1974-06 起，1999 年以前是歐洲貨幣單位換算）';
COMMENT ON COLUMN "export"."v_monthly_usd_exchange_rates"."avg_units_per_usd" IS '一美元兌多少該貨幣，當月平均';

CREATE VIEW "export"."v_daily_us_treasury_yields_10y" AS
SELECT
  "trade_date",
  "yield_rate_percent" AS "yield_rate_pct",
  "updated_at"
FROM "public"."daily_us_treasury_yield_10y";

COMMENT ON VIEW "export"."v_daily_us_treasury_yields_10y" IS
  '美國 10 年期公債殖利率（美國財政部每日票面殖利率曲線），美國債市每個交易日一列，1990-01-02 起。由 daily-us-treasury-yield-10y 匯入寫。';
COMMENT ON COLUMN "export"."v_daily_us_treasury_yields_10y"."trade_date" IS '美國日期';
COMMENT ON COLUMN "export"."v_daily_us_treasury_yields_10y"."yield_rate_pct" IS '年息百分比（1 = 1%）';

CREATE VIEW "export"."v_daily_wti_crude_oil_prices" AS
SELECT
  "trade_date",
  "price_usd_per_barrel",
  "updated_at"
FROM "public"."daily_wti_crude_oil_price";

COMMENT ON VIEW "export"."v_daily_wti_crude_oil_prices" IS
  '西德州原油現貨價（美國能源資訊署 EIA 的 RWTC，Cushing 交貨），美國每個交易日一列，1986-01-02 起，每週三公布到前幾天。由 daily-wti-crude-oil-price 匯入寫。';
COMMENT ON COLUMN "export"."v_daily_wti_crude_oil_prices"."trade_date" IS '美國日期';
COMMENT ON COLUMN "export"."v_daily_wti_crude_oil_prices"."price_usd_per_barrel" IS '美元／桶；2020-04-20 是 -36.98，負值是真的';

COMMIT;
