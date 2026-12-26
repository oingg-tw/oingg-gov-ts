-- 房市五支、人口一支（使用者 2026-12-26 決定收）。新表、新 view，不動既有的。欄名和單位照數據中台 2026-12-26 定的規則。
BEGIN;
SET LOCAL lock_timeout = '3s';

CREATE TABLE "public"."monthly_ownership_registration" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "property_type" TEXT NOT NULL,
    "county_code" TEXT NOT NULL,
    "registration_type" TEXT NOT NULL,
    "county_name" TEXT NOT NULL,
    "registration_count" INTEGER NOT NULL,
    "area_sqm" DECIMAL(16,2) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_ownership_registration_pkey" PRIMARY KEY ("year","month","property_type","county_code","registration_type")
);

CREATE TABLE "public"."monthly_building_start" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "county_name" TEXT NOT NULL,
    "county_code" TEXT,
    "start_count" INTEGER NOT NULL,
    "building_count" INTEGER NOT NULL,
    "floor_area_sqm" INTEGER NOT NULL,
    "construction_cost_thousand_ntd" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_building_start_pkey" PRIMARY KEY ("year","month","county_name")
);

CREATE TABLE "public"."monthly_taipei_housing_price_index" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "housing_type" TEXT NOT NULL,
    "index_value" DECIMAL(8,2) NOT NULL,
    "standard_total_price_ntd" INTEGER NOT NULL,
    "standard_unit_price_ntd_per_ping" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_taipei_housing_price_index_pkey" PRIMARY KEY ("year","month","housing_type")
);

CREATE TABLE "public"."monthly_consumer_loan_balance" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "loan_type" TEXT NOT NULL,
    "balance_million_ntd" INTEGER NOT NULL,
    "yoy_change_percent" DECIMAL(12,5),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_consumer_loan_balance_pkey" PRIMARY KEY ("year","month","loan_type")
);

CREATE TABLE "public"."monthly_youth_home_loan" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "bank_name" TEXT NOT NULL,
    "applied_count" INTEGER NOT NULL,
    "applied_amount_million_ntd" INTEGER NOT NULL,
    "cumulative_applied_count" INTEGER NOT NULL,
    "cumulative_applied_amount_million_ntd" INTEGER NOT NULL,
    "disbursed_count" INTEGER NOT NULL,
    "disbursed_amount_million_ntd" INTEGER NOT NULL,
    "cumulative_disbursed_count" INTEGER NOT NULL,
    "cumulative_disbursed_amount_million_ntd" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_youth_home_loan_pkey" PRIMARY KEY ("year","month","bank_name")
);

CREATE TABLE "public"."monthly_township_population" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "township_code" TEXT NOT NULL,
    "county_code" TEXT NOT NULL,
    "county_name" TEXT NOT NULL,
    "township_name" TEXT NOT NULL,
    "household_count" INTEGER NOT NULL,
    "population_total" INTEGER NOT NULL,
    "population_male" INTEGER NOT NULL,
    "population_female" INTEGER NOT NULL,
    "birth_count" INTEGER NOT NULL,
    "death_count" INTEGER NOT NULL,
    "marriage_count" INTEGER NOT NULL,
    "divorce_count" INTEGER NOT NULL,
    "population_age_0_9" INTEGER NOT NULL,
    "population_age_10_19" INTEGER NOT NULL,
    "population_age_20_29" INTEGER NOT NULL,
    "population_age_30_39" INTEGER NOT NULL,
    "population_age_40_49" INTEGER NOT NULL,
    "population_age_50_59" INTEGER NOT NULL,
    "population_age_60_69" INTEGER NOT NULL,
    "population_age_70_79" INTEGER NOT NULL,
    "population_age_80_over" INTEGER NOT NULL,
    "population_age_0_14" INTEGER NOT NULL,
    "population_age_65_over" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_township_population_pkey" PRIMARY KEY ("year","month","township_code")
);

CREATE VIEW "export"."v_monthly_ownership_registrations" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "property_type",
  "county_code",
  "county_name",
  "registration_type",
  "registration_count",
  "area_sqm",
  (make_date("year", "month", 1) + INTERVAL '2 months 4 days')::date AS "estimated_announcement_date",
  "updated_at"
FROM "public"."monthly_ownership_registration";

COMMENT ON VIEW "export"."v_monthly_ownership_registrations" IS
  '各縣市每月的建物、土地所有權登記，按登記原因分（內政部，data.gov.tw 13898、13867），一個（月份, property_type, county_code, registration_type）一列，1999-01 起。沒有全國列和合計列，加總就是（匯入時核對過等於官方合計）。登記通常比簽約晚一個月左右。building 加 sale 就是 v_monthly_building_sale_registrations。由 monthly-ownership-registration 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_ownership_registrations"."property_type" IS 'building 建物、land 土地；registration_count 的單位不同，不能相加';
COMMENT ON COLUMN "export"."v_monthly_ownership_registrations"."county_code" IS '縣市的英文字母代碼，跟 v_monthly_new_mortgages_by_county 相同';
COMMENT ON COLUMN "export"."v_monthly_ownership_registrations"."registration_type" IS 'first_registration 第一次登記（新屋完工）、sale 買賣、auction 拍賣（法拍）、inheritance 繼承、gift 贈與、spousal_gift 夫妻贈與、expropriation 徵收、exchange 交換、partition 共有物分割、trust 信託、court_ruling 法院判決調解和解、other 其他。第一次登記以外都是移轉';
COMMENT ON COLUMN "export"."v_monthly_ownership_registrations"."registration_count" IS '建物是棟數（以建號計，公寓一戶算一棟），土地是筆數；0 是當月沒有';
COMMENT ON COLUMN "export"."v_monthly_ownership_registrations"."area_sqm" IS '平方公尺；來源有極少數是負的更正';
COMMENT ON COLUMN "export"."v_monthly_ownership_registrations"."estimated_announcement_date" IS '推估公告日，不是真的公告日：資料月份後第二個月的 5 日。官方預告是次月 23～27 日；更早年度的實際公告日沒有紀錄';

CREATE VIEW "export"."v_monthly_building_starts" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "county_code",
  "county_name",
  "start_count",
  "building_count",
  "floor_area_sqm",
  "construction_cost_thousand_ntd",
  (make_date("year", "month", 1) + INTERVAL '2 months 9 days')::date AS "estimated_announcement_date",
  "updated_at"
FROM "public"."monthly_building_start";

COMMENT ON VIEW "export"."v_monthly_building_starts" IS
  '各縣市每月開工的建築物（內政部，data.gov.tw 13490），一個（月份, county_name）一列，2009-01 起。沒有全國列，加總就是（匯入時核對過等於官方合計）。包含住宅以外的建物。由 monthly-building-start 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_building_starts"."county_code" IS '縣市的英文字母代碼，跟 v_monthly_new_mortgages_by_county 相同；國家公園、其他內政部指定特設主管建築機關（科學園區等）不是縣市，是 null，算全國時要一起加';
COMMENT ON COLUMN "export"."v_monthly_building_starts"."start_count" IS '件數；0 是當月沒有';
COMMENT ON COLUMN "export"."v_monthly_building_starts"."building_count" IS '棟數';
COMMENT ON COLUMN "export"."v_monthly_building_starts"."floor_area_sqm" IS '總樓地板面積，平方公尺';
COMMENT ON COLUMN "export"."v_monthly_building_starts"."construction_cost_thousand_ntd" IS '工程造價，新台幣千元，申報的造價，不是市價';
COMMENT ON COLUMN "export"."v_monthly_building_starts"."estimated_announcement_date" IS '推估公告日，不是真的公告日：資料月份後第二個月的 10 日，跟建照使照（v_monthly_building_permits）同一個公布時程；更早年度的實際公告日沒有紀錄';

CREATE VIEW "export"."v_monthly_taipei_housing_price_indices" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "housing_type",
  "index_value",
  "standard_total_price_ntd",
  "standard_unit_price_ntd_per_ping",
  (make_date("year", "month", 1) + INTERVAL '4 months 4 days')::date AS "estimated_announcement_date",
  "updated_at"
FROM "public"."monthly_taipei_housing_price_index";

COMMENT ON VIEW "export"."v_monthly_taipei_housing_price_indices" IS
  '臺北市住宅價格月指數（臺北市政府地政局，data.gov.tw 121381），用實價登錄編的，一個（月份, housing_type）一列，2012-08 起。只有臺北市。只有最新值，公布後可能修正。由 monthly-taipei-housing-price-index 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_taipei_housing_price_indices"."housing_type" IS 'all 全市、walk_up 公寓、high_rise 大樓、small_unit 小宅。是同一批交易的不同分法，不是互斥的分類';
COMMENT ON COLUMN "export"."v_monthly_taipei_housing_price_indices"."index_value" IS '民國 107 年（2018）平均 = 100，各類各自定基，不同類的指數不能比高低';
COMMENT ON COLUMN "export"."v_monthly_taipei_housing_price_indices"."standard_total_price_ntd" IS '標準住宅總價，元；來源單位是萬元';
COMMENT ON COLUMN "export"."v_monthly_taipei_housing_price_indices"."standard_unit_price_ntd_per_ping" IS '標準住宅單價，元／坪；來源單位是萬元／坪';
COMMENT ON COLUMN "export"."v_monthly_taipei_housing_price_indices"."estimated_announcement_date" IS '推估公告日，不是真的公告日：資料月份後第四個月的 5 日。來源沒有寫公布日，2026-12-26 看到的最新一期是 2026-09';

CREATE VIEW "export"."v_monthly_consumer_loan_balances" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "loan_type",
  "balance_million_ntd",
  "yoy_change_percent" AS "yoy_change_pct",
  (make_date("year", "month", 1) + INTERVAL '2 months 4 days')::date AS "estimated_announcement_date",
  "updated_at"
FROM "public"."monthly_consumer_loan_balance";

COMMENT ON VIEW "export"."v_monthly_consumer_loan_balances" IS
  '消費者貸款和建築貸款的月底餘額（中央銀行，data.gov.tw 6549），一個（月份, loan_type）一列，1988-07 起，信用卡循環從 1997-01 起。是還沒還的餘額，不是當月新借的（新借的看 v_monthly_five_major_bank_new_loans、v_monthly_new_loans_by_age）。由 monthly-consumer-loan-balance 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_consumer_loan_balances"."loan_type" IS 'consumer_total 消費者貸款小計，等於 mortgage 購置住宅、home_improvement 房屋修繕、auto 汽車、employee_welfare 機關團體職工福利、other_consumer 其他個人消費、credit_card_revolving 信用卡循環相加；construction 建築貸款（借給建商的）不在小計裡';
COMMENT ON COLUMN "export"."v_monthly_consumer_loan_balances"."balance_million_ntd" IS '新台幣百萬元';
COMMENT ON COLUMN "export"."v_monthly_consumer_loan_balances"."yoy_change_pct" IS '跟去年同月比，%（1 = 1%）；null 是沒有前一年';
COMMENT ON COLUMN "export"."v_monthly_consumer_loan_balances"."estimated_announcement_date" IS '推估公告日，不是真的公告日：資料月份後第二個月的 5 日。央行次月底換檔；更早年度的實際公告日沒有紀錄';

CREATE VIEW "export"."v_monthly_youth_home_loans" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "bank_name",
  "applied_count",
  "applied_amount_million_ntd",
  "cumulative_applied_count",
  "cumulative_applied_amount_million_ntd",
  "disbursed_count",
  "disbursed_amount_million_ntd",
  "cumulative_disbursed_count",
  "cumulative_disbursed_amount_million_ntd",
  (make_date("year", "month", 1) + INTERVAL '2 months 4 days')::date AS "estimated_announcement_date",
  "updated_at"
FROM "public"."monthly_youth_home_loan";

COMMENT ON VIEW "export"."v_monthly_youth_home_loans" IS
  '青年安心成家貸款（新青安）每月受理和撥貸，按承辦的公股銀行分（財政部國庫署，data.gov.tw 7383），一個（月份, bank_name）一列。來源只有最新一個月，2026-10 起累積，更早的沒有。沒有合計列。臺灣中小企業銀行的累計受理比累計撥貸少很多，是來源填的，照原樣存。由 monthly-youth-home-loan 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_youth_home_loans"."bank_name" IS '來源原文，有的寫銀行、有的寫金控';
COMMENT ON COLUMN "export"."v_monthly_youth_home_loans"."applied_count" IS '當月受理戶數';
COMMENT ON COLUMN "export"."v_monthly_youth_home_loans"."applied_amount_million_ntd" IS '當月受理金額，新台幣百萬元；來源單位是億元';
COMMENT ON COLUMN "export"."v_monthly_youth_home_loans"."cumulative_applied_count" IS '開辦以來累計受理戶數';
COMMENT ON COLUMN "export"."v_monthly_youth_home_loans"."disbursed_count" IS '當月撥貸戶數';
COMMENT ON COLUMN "export"."v_monthly_youth_home_loans"."disbursed_amount_million_ntd" IS '當月撥貸金額，新台幣百萬元；來源單位是億元';
COMMENT ON COLUMN "export"."v_monthly_youth_home_loans"."cumulative_disbursed_count" IS '開辦以來累計撥貸戶數';
COMMENT ON COLUMN "export"."v_monthly_youth_home_loans"."estimated_announcement_date" IS '推估公告日，不是真的公告日：資料月份後第二個月的 5 日；來源沒有寫公布日';

CREATE VIEW "export"."v_monthly_township_populations" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "township_code",
  "county_code",
  "county_name",
  "township_name",
  "household_count",
  "population_total",
  "population_male",
  "population_female",
  "birth_count",
  "death_count",
  "marriage_count",
  "divorce_count",
  "population_age_0_9",
  "population_age_10_19",
  "population_age_20_29",
  "population_age_30_39",
  "population_age_40_49",
  "population_age_50_59",
  "population_age_60_69",
  "population_age_70_79",
  "population_age_80_over",
  "population_age_0_14",
  "population_age_65_over",
  (make_date("year", "month", 1) + INTERVAL '1 months 14 days')::date AS "estimated_announcement_date",
  "updated_at"
FROM "public"."monthly_township_population";

COMMENT ON VIEW "export"."v_monthly_township_populations" IS
  '鄉鎮市區每月的戶數、人口、年齡層和出生、死亡、結婚、離婚（內政部戶政司，data.gov.tw 77140、77132），一個（月份, township_code）一列，368 個鄉鎮市區，2018-01 起，從村里資料加總。是戶籍人口，不是實際住在那裡的人。出生、死亡、結婚、離婚是當月登記的，不是當月發生的。由 monthly-township-population 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_township_populations"."township_code" IS '戶政司行政區代碼的前 8 碼';
COMMENT ON COLUMN "export"."v_monthly_township_populations"."county_code" IS '縣市的英文字母代碼，跟 v_monthly_new_mortgages_by_county 相同';
COMMENT ON COLUMN "export"."v_monthly_township_populations"."township_name" IS '鄉鎮市區名稱';
COMMENT ON COLUMN "export"."v_monthly_township_populations"."household_count" IS '戶數';
COMMENT ON COLUMN "export"."v_monthly_township_populations"."marriage_count" IS '結婚對數';
COMMENT ON COLUMN "export"."v_monthly_township_populations"."divorce_count" IS '離婚對數';
COMMENT ON COLUMN "export"."v_monthly_township_populations"."population_age_0_9" IS '0～9 歲。從這裡到 population_age_80_over 是十歲一層，加起來等於 population_total';
COMMENT ON COLUMN "export"."v_monthly_township_populations"."population_age_0_14" IS '0～14 歲，算扶養比用；跟十歲一層的欄位重疊，不要相加';
COMMENT ON COLUMN "export"."v_monthly_township_populations"."population_age_65_over" IS '65 歲以上，算扶養比用；跟十歲一層的欄位重疊，不要相加';
COMMENT ON COLUMN "export"."v_monthly_township_populations"."estimated_announcement_date" IS '推估公告日，不是真的公告日：次月 15 日。戶政司約次月 10 日前後公布，2026-11 的資料 2026-12-08 就有了，只看過這一次';

COMMIT;
