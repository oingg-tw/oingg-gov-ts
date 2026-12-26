-- 薪資（主計總處、勞動部）、買房契約單價（聯徵中心）、存放款利率與逾放（央行、銀行局）、信用卡發卡機構（銀行局）。
-- 使用者 2026-12-26 核准收；view 和欄名數據選股中台同日核過。只加新表、新 view。
BEGIN;
SET LOCAL lock_timeout = '3s';

CREATE TABLE "public"."monthly_salary_by_industry" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "group_type" TEXT NOT NULL,
    "group_name" TEXT NOT NULL,
    "average_regular_salary_ntd" INTEGER,
    "average_total_salary_ntd" INTEGER,
    "release_status" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_salary_by_industry_pkey" PRIMARY KEY ("year", "month", "group_type", "group_name")
);

CREATE VIEW "export"."v_monthly_salaries_by_industry" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "group_type",
  "group_name",
  "average_regular_salary_ntd",
  "average_total_salary_ntd",
  "release_status",
  "updated_at"
FROM "public"."monthly_salary_by_industry";

COMMENT ON VIEW "export"."v_monthly_salaries_by_industry" IS
  '受僱員工每人每月平均薪資（主計總處「受僱員工薪資調查」，工業及服務業），1980 年起，每月公布兩個月前的數字，前一個月的會修正。不含農林漁牧業、政府機關、小學以上公私立學校、宗教和職業團體。涵蓋的行業改過：2009 年起加教育業的補教與輔助業，2019 年起加研究發展、學前教育和社會工作服務業。年平均不收，要用就自己算';
COMMENT ON COLUMN "export"."v_monthly_salaries_by_industry"."year_month" IS '資料月份，存那個月的 1 號';
COMMENT ON COLUMN "export"."v_monthly_salaries_by_industry"."group_type" IS '怎麼分：total 全體；sex 性別；broad_industry 工業、服務業；standard_industry 行業統計分類的大類';
COMMENT ON COLUMN "export"."v_monthly_salaries_by_industry"."group_name" IS '名稱，照來源（工業及服務業、男性、製造業……）';
COMMENT ON COLUMN "export"."v_monthly_salaries_by_industry"."average_regular_salary_ntd" IS '平均每人經常性薪資，元：本薪、按月給的固定津貼和獎金，不含加班費、年終、三節獎金';
COMMENT ON COLUMN "export"."v_monthly_salaries_by_industry"."average_total_salary_ntd" IS '平均每人總薪資，元：經常性薪資加上加班費、年終、三節、績效獎金等。1、2 月會因為年終獎金特別高';
COMMENT ON COLUMN "export"."v_monthly_salaries_by_industry"."release_status" IS 'preliminary 初步統計；revised 修正後；null 是來源沒有標';

CREATE TABLE "public"."annual_salary_by_occupation" (
    "year" INTEGER NOT NULL,
    "standard_industry_code" TEXT NOT NULL,
    "standard_industry_name" TEXT NOT NULL,
    "occupation_name" TEXT NOT NULL,
    "employee_count" INTEGER,
    "average_regular_salary_ntd" INTEGER,
    "average_monthly_total_salary_ntd" INTEGER,
    "prior_year_average_annual_salary_ntd" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "annual_salary_by_occupation_pkey" PRIMARY KEY ("year", "standard_industry_code", "occupation_name")
);

CREATE VIEW "export"."v_annual_salaries_by_occupation" AS
SELECT
  "year",
  "standard_industry_code",
  "standard_industry_name",
  "occupation_name",
  "employee_count",
  "average_regular_salary_ntd",
  "average_monthly_total_salary_ntd",
  "prior_year_average_annual_salary_ntd",
  "updated_at"
FROM "public"."annual_salary_by_occupation";

COMMENT ON VIEW "export"."v_annual_salaries_by_occupation" IS
  '各職業的平均薪資和人數（勞動部職類別薪資調查，每年 7 月調查、隔年公布），一個行業、一種職業一列，2003 年起。2003～2024 年只有大類和全體合計，2025 年起有中類。不能直接比的地方：職業和行業的分類改過很多次（2008、2011、2013、2018、2022、2023 年），同名才接得起來；2023 年起只算全時員工、全年薪資改用報稅資料，勞動部寫明跟以前不宜比較';
COMMENT ON COLUMN "export"."v_annual_salaries_by_occupation"."year" IS '調查年，薪資是那年 7 月的';
COMMENT ON COLUMN "export"."v_annual_salaries_by_occupation"."standard_industry_code" IS '行業統計分類代碼，10 碼照來源：第一個字母是大類，後面全是 0 的就是整個大類（K000000000 金融及保險業、K641200000 銀行業）；total 是工業及服務業合計，只到 2025 年；R7- 開頭的是 2003～2007 年舊分類、跟現在的大類對不上的五個';
COMMENT ON COLUMN "export"."v_annual_salaries_by_occupation"."standard_industry_name" IS '這個代碼的行業名稱，大類照那一年的來源';
COMMENT ON COLUMN "export"."v_annual_salaries_by_occupation"."occupation_name" IS '職業名稱，照來源；主管及監督人員、專業人員這種大類也各是一列';
COMMENT ON COLUMN "export"."v_annual_salaries_by_occupation"."employee_count" IS '7 月底受僱員工人數；2023 年起只算全時員工';
COMMENT ON COLUMN "export"."v_annual_salaries_by_occupation"."average_regular_salary_ntd" IS '7 月平均每人經常性薪資，元';
COMMENT ON COLUMN "export"."v_annual_salaries_by_occupation"."average_monthly_total_salary_ntd" IS '7 月平均每人總薪資（經常性加非經常性），元；只有 2003～2021 年';
COMMENT ON COLUMN "export"."v_annual_salaries_by_occupation"."prior_year_average_annual_salary_ntd" IS '前一年全年平均每人薪資，元；2022 年起才有。2022 年是調查的過去一年總薪資，2023 年起是報稅資料的全年薪資所得，不含加班費和免稅伙食津貼';

CREATE TABLE "public"."annual_starting_salary" (
    "year" INTEGER NOT NULL,
    "education_level" TEXT NOT NULL,
    "group_type" TEXT NOT NULL,
    "group_name" TEXT NOT NULL,
    "share_pct" DECIMAL(10,4),
    "average_salary_ntd" INTEGER,
    "p10_salary_ntd" INTEGER,
    "p25_salary_ntd" INTEGER,
    "median_salary_ntd" INTEGER,
    "p75_salary_ntd" INTEGER,
    "p90_salary_ntd" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "annual_starting_salary_pkey" PRIMARY KEY ("year", "education_level", "group_type", "group_name")
);

CREATE VIEW "export"."v_annual_starting_salaries" AS
SELECT
  "year",
  "education_level",
  "group_type",
  "group_name",
  "share_pct",
  "average_salary_ntd",
  "p10_salary_ntd",
  "p25_salary_ntd",
  "median_salary_ntd",
  "p75_salary_ntd",
  "p90_salary_ntd",
  "updated_at"
FROM "public"."annual_starting_salary";

COMMENT ON VIEW "export"."v_annual_starting_salaries" IS
  '畢業後第一份工作的全時薪資（勞動部，每年 4 月底公布前一年），從教育部畢業生名冊、勞退月提繳工資、公教人員保險的大數據算，不是問卷。來源只放最新一年，2025 年起一年一年累積';
COMMENT ON COLUMN "export"."v_annual_starting_salaries"."year" IS '年';
COMMENT ON COLUMN "export"."v_annual_starting_salaries"."education_level" IS '教育程度，照來源；「全體」是全部';
COMMENT ON COLUMN "export"."v_annual_starting_salaries"."group_type" IS '怎麼分：total 全體；sex 性別；company_size 公司規模；standard_industry 行業大類；field_of_study 就讀學科';
COMMENT ON COLUMN "export"."v_annual_starting_salaries"."group_name" IS '名稱，照來源；total 的是「全體」';
COMMENT ON COLUMN "export"."v_annual_starting_salaries"."share_pct" IS '占該教育程度初任人員的百分比';
COMMENT ON COLUMN "export"."v_annual_starting_salaries"."average_salary_ntd" IS '平均月薪，元；來源以千元公布';
COMMENT ON COLUMN "export"."v_annual_starting_salaries"."p10_salary_ntd" IS '第 10 百分位（D1），元';
COMMENT ON COLUMN "export"."v_annual_starting_salaries"."p25_salary_ntd" IS '第 25 百分位（Q1），元';
COMMENT ON COLUMN "export"."v_annual_starting_salaries"."median_salary_ntd" IS '中位數，元';
COMMENT ON COLUMN "export"."v_annual_starting_salaries"."p75_salary_ntd" IS '第 75 百分位（Q3），元';
COMMENT ON COLUMN "export"."v_annual_starting_salaries"."p90_salary_ntd" IS '第 90 百分位（D9），元';

CREATE TABLE "public"."quarterly_home_contract_price" (
    "year" INTEGER NOT NULL,
    "quarter" INTEGER NOT NULL,
    "county_code" TEXT NOT NULL,
    "county_name" TEXT NOT NULL,
    "building_type" TEXT NOT NULL,
    "p10_price_per_ping" INTEGER NOT NULL,
    "p20_price_per_ping" INTEGER NOT NULL,
    "p30_price_per_ping" INTEGER NOT NULL,
    "p40_price_per_ping" INTEGER NOT NULL,
    "median_price_per_ping" INTEGER NOT NULL,
    "p60_price_per_ping" INTEGER NOT NULL,
    "p70_price_per_ping" INTEGER NOT NULL,
    "p80_price_per_ping" INTEGER NOT NULL,
    "p90_price_per_ping" INTEGER NOT NULL,
    "average_price_per_ping" INTEGER NOT NULL,
    "contract_count" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quarterly_home_contract_price_pkey" PRIMARY KEY ("year", "quarter", "county_code", "building_type")
);

CREATE VIEW "export"."v_quarterly_home_contract_prices" AS
SELECT
  "year",
  "quarter",
  "county_code",
  "county_name",
  "building_type",
  "p10_price_per_ping",
  "p20_price_per_ping",
  "p30_price_per_ping",
  "p40_price_per_ping",
  "median_price_per_ping",
  "p60_price_per_ping",
  "p70_price_per_ping",
  "p80_price_per_ping",
  "p90_price_per_ping",
  "average_price_per_ping",
  "contract_count",
  "updated_at"
FROM "public"."quarterly_home_contract_price";

COMMENT ON VIEW "export"."v_quarterly_home_contract_prices" IS
  '個人買房契約單價的分布（聯徵中心，銀行報送的房貸擔保品），一季、一個縣市、一種建物類別一列。來源只放最新一季，2026 年第 3 季起一季一季累積；更早的逐筆在 v_home_contracts。只有跟銀行貸款的案子，不是全部成交';
COMMENT ON COLUMN "export"."v_quarterly_home_contract_prices"."year" IS '買賣契約的年';
COMMENT ON COLUMN "export"."v_quarterly_home_contract_prices"."quarter" IS '買賣契約的季';
COMMENT ON COLUMN "export"."v_quarterly_home_contract_prices"."county_code" IS '縣市的英文字母代碼';
COMMENT ON COLUMN "export"."v_quarterly_home_contract_prices"."county_name" IS '縣市';
COMMENT ON COLUMN "export"."v_quarterly_home_contract_prices"."building_type" IS 'total 全部；apartment 公寓；studio 套房；townhouse 透天厝；elevator_building 電梯大廈';
COMMENT ON COLUMN "export"."v_quarterly_home_contract_prices"."p10_price_per_ping" IS '第 10 百分位，元/坪';
COMMENT ON COLUMN "export"."v_quarterly_home_contract_prices"."p20_price_per_ping" IS '第 20 百分位，元/坪';
COMMENT ON COLUMN "export"."v_quarterly_home_contract_prices"."p30_price_per_ping" IS '第 30 百分位，元/坪';
COMMENT ON COLUMN "export"."v_quarterly_home_contract_prices"."p40_price_per_ping" IS '第 40 百分位，元/坪';
COMMENT ON COLUMN "export"."v_quarterly_home_contract_prices"."median_price_per_ping" IS '中位數，元/坪';
COMMENT ON COLUMN "export"."v_quarterly_home_contract_prices"."p60_price_per_ping" IS '第 60 百分位，元/坪';
COMMENT ON COLUMN "export"."v_quarterly_home_contract_prices"."p70_price_per_ping" IS '第 70 百分位，元/坪';
COMMENT ON COLUMN "export"."v_quarterly_home_contract_prices"."p80_price_per_ping" IS '第 80 百分位，元/坪';
COMMENT ON COLUMN "export"."v_quarterly_home_contract_prices"."p90_price_per_ping" IS '第 90 百分位，元/坪';
COMMENT ON COLUMN "export"."v_quarterly_home_contract_prices"."average_price_per_ping" IS '平均，元/坪';
COMMENT ON COLUMN "export"."v_quarterly_home_contract_prices"."contract_count" IS '件數';

CREATE TABLE "public"."home_contract" (
    "id" BIGSERIAL NOT NULL,
    "year" INTEGER NOT NULL,
    "quarter" INTEGER NOT NULL,
    "county_code" TEXT NOT NULL,
    "county_name" TEXT NOT NULL,
    "township_name" TEXT NOT NULL,
    "building_type" TEXT NOT NULL,
    "price_per_ping" INTEGER NOT NULL,
    "floor_area_from_ping" INTEGER,
    "floor_area_to_ping" INTEGER,
    "building_age_from_years" INTEGER NOT NULL,
    "building_age_to_years" INTEGER,
    "includes_parking" BOOLEAN NOT NULL,
    "duplicate_ordinal" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "home_contract_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "home_contract_year_quarter_county_code_idx" ON "public"."home_contract"("year", "quarter", "county_code");

CREATE VIEW "export"."v_home_contracts" AS
SELECT
  "year",
  "quarter",
  "county_code",
  "county_name",
  "township_name",
  "building_type",
  "price_per_ping",
  "floor_area_from_ping",
  "floor_area_to_ping",
  "building_age_from_years",
  "building_age_to_years",
  "includes_parking",
  "duplicate_ordinal",
  "updated_at"
FROM "public"."home_contract";

COMMENT ON VIEW "export"."v_home_contracts" IS
  '個人買房的契約單價，一件一列，2023 年第 1 季起（聯徵中心，銀行報送的房貸擔保品，已去識別）。只有跟銀行貸款的案子，不是全部成交，也沒有地址、總價和樓層；面積和屋齡來源只給區間。沒有澎湖和連江。單價照來源，有極少數不合理的（最低 100 元/坪），沒有濾掉';
COMMENT ON COLUMN "export"."v_home_contracts"."year" IS '買賣契約的年';
COMMENT ON COLUMN "export"."v_home_contracts"."quarter" IS '買賣契約的季';
COMMENT ON COLUMN "export"."v_home_contracts"."county_code" IS '縣市的英文字母代碼';
COMMENT ON COLUMN "export"."v_home_contracts"."county_name" IS '縣市';
COMMENT ON COLUMN "export"."v_home_contracts"."township_name" IS '鄉鎮市區';
COMMENT ON COLUMN "export"."v_home_contracts"."building_type" IS 'apartment 公寓；studio 套房；townhouse 透天厝；elevator_building 電梯大廈';
COMMENT ON COLUMN "export"."v_home_contracts"."price_per_ping" IS '契約單價，元/坪';
COMMENT ON COLUMN "export"."v_home_contracts"."floor_area_from_ping" IS '建坪區間的下限，坪；「10 以下」是 null';
COMMENT ON COLUMN "export"."v_home_contracts"."floor_area_to_ping" IS '建坪區間的上限，坪；「201 以上」是 null';
COMMENT ON COLUMN "export"."v_home_contracts"."building_age_from_years" IS '屋齡區間的下限，年';
COMMENT ON COLUMN "export"."v_home_contracts"."building_age_to_years" IS '屋齡區間的上限，年；「51 年以上」是 null';
COMMENT ON COLUMN "export"."v_home_contracts"."includes_parking" IS '單價是否含車位價格';
COMMENT ON COLUMN "export"."v_home_contracts"."duplicate_ordinal" IS '前面每一欄都相同的第幾件，從 1 開始';

CREATE TABLE "public"."quarterly_deposit_loan_rate" (
    "year" INTEGER NOT NULL,
    "quarter" INTEGER NOT NULL,
    "institution_type" TEXT NOT NULL,
    "average_deposit_rate_pct" DECIMAL(10,4),
    "average_loan_rate_pct" DECIMAL(10,4),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quarterly_deposit_loan_rate_pkey" PRIMARY KEY ("year", "quarter", "institution_type")
);

CREATE VIEW "export"."v_quarterly_deposit_loan_rates" AS
SELECT
  "year",
  "quarter",
  "institution_type",
  "average_deposit_rate_pct",
  "average_loan_rate_pct",
  "updated_at"
FROM "public"."quarterly_deposit_loan_rate";

COMMENT ON VIEW "export"."v_quarterly_deposit_loan_rates" IS
  '存款、放款的加權平均利率（央行），一季、一類金融機構一列，1997 年起。放款減存款就是存放利差';
COMMENT ON COLUMN "export"."v_quarterly_deposit_loan_rates"."year" IS '年';
COMMENT ON COLUMN "export"."v_quarterly_deposit_loan_rates"."quarter" IS '季';
COMMENT ON COLUMN "export"."v_quarterly_deposit_loan_rates"."institution_type" IS 'domestic_bank 本國銀行；foreign_bank_branch 外國銀行在台分行；credit_cooperative 信用合作社；farmers_fishers_credit_department 農漁會信用部；trust_investment_company 信託投資公司（2000 年代陸續改制，之後是 null）';
COMMENT ON COLUMN "export"."v_quarterly_deposit_loan_rates"."average_deposit_rate_pct" IS '存款加權平均利率，年利率百分比';
COMMENT ON COLUMN "export"."v_quarterly_deposit_loan_rates"."average_loan_rate_pct" IS '放款加權平均利率，年利率百分比';

CREATE TABLE "public"."monthly_domestic_bank_overdue_loan" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "non_performing_loan_million_ntd" INTEGER NOT NULL,
    "total_loan_million_ntd" INTEGER NOT NULL,
    "non_performing_loan_ratio_pct" DECIMAL(10,4) NOT NULL,
    "loan_loss_allowance_million_ntd" INTEGER NOT NULL,
    "allowance_coverage_ratio_pct" DECIMAL(10,4) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_domestic_bank_overdue_loan_pkey" PRIMARY KEY ("year", "month")
);

CREATE VIEW "export"."v_monthly_domestic_bank_overdue_loans" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "non_performing_loan_million_ntd",
  "total_loan_million_ntd",
  "non_performing_loan_ratio_pct",
  "loan_loss_allowance_million_ntd",
  "allowance_coverage_ratio_pct",
  "updated_at"
FROM "public"."monthly_domestic_bank_overdue_loan";

COMMENT ON VIEW "export"."v_monthly_domestic_bank_overdue_loans" IS
  '全體本國銀行合計的逾期放款（央行金檢處），2016 年起。中間有幾個月來源沒有。每一家的在 v_monthly_bank_asset_qualities';
COMMENT ON COLUMN "export"."v_monthly_domestic_bank_overdue_loans"."year_month" IS '資料月份，存那個月的 1 號';
COMMENT ON COLUMN "export"."v_monthly_domestic_bank_overdue_loans"."non_performing_loan_million_ntd" IS '逾期放款餘額，百萬元';
COMMENT ON COLUMN "export"."v_monthly_domestic_bank_overdue_loans"."total_loan_million_ntd" IS '放款總餘額，百萬元';
COMMENT ON COLUMN "export"."v_monthly_domestic_bank_overdue_loans"."non_performing_loan_ratio_pct" IS '逾放比率，百分比';
COMMENT ON COLUMN "export"."v_monthly_domestic_bank_overdue_loans"."loan_loss_allowance_million_ntd" IS '備抵呆帳餘額，百萬元';
COMMENT ON COLUMN "export"."v_monthly_domestic_bank_overdue_loans"."allowance_coverage_ratio_pct" IS '備抵呆帳占逾期放款的百分比（覆蓋率）';

CREATE TABLE "public"."monthly_bank_asset_quality" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "bank_name" TEXT NOT NULL,
    "deposit_million_ntd" INTEGER,
    "cumulative_pretax_income_million_ntd" INTEGER,
    "total_loan_million_ntd" INTEGER,
    "non_performing_loan_million_ntd" INTEGER,
    "non_performing_loan_ratio_pct" DECIMAL(10,4),
    "loan_loss_allowance_million_ntd" INTEGER,
    "allowance_coverage_ratio_pct" DECIMAL(16,4),
    "net_worth_million_ntd" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_bank_asset_quality_pkey" PRIMARY KEY ("year", "month", "bank_name")
);

CREATE VIEW "export"."v_monthly_bank_asset_qualities" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "bank_name",
  "deposit_million_ntd",
  "cumulative_pretax_income_million_ntd",
  "total_loan_million_ntd",
  "non_performing_loan_million_ntd",
  "non_performing_loan_ratio_pct",
  "loan_loss_allowance_million_ntd",
  "allowance_coverage_ratio_pct",
  "net_worth_million_ntd",
  "updated_at"
FROM "public"."monthly_bank_asset_quality";

COMMENT ON VIEW "export"."v_monthly_bank_asset_qualities" IS
  '每家本國銀行每月的存款、放款、獲利、逾期放款和備抵呆帳（銀行自己向檢查局申報的），2005 年起。銀行合併、改名的，照當月的名稱，不往回改';
COMMENT ON COLUMN "export"."v_monthly_bank_asset_qualities"."year_month" IS '資料月份，存那個月的 1 號';
COMMENT ON COLUMN "export"."v_monthly_bank_asset_qualities"."bank_name" IS '銀行簡稱：去掉「股份有限公司」，「商業銀行」「國際商業銀行」寫成「銀行」';
COMMENT ON COLUMN "export"."v_monthly_bank_asset_qualities"."deposit_million_ntd" IS '存款，百萬元';
COMMENT ON COLUMN "export"."v_monthly_bank_asset_qualities"."cumulative_pretax_income_million_ntd" IS '稅前盈餘，百萬元，當年 1 月累計到這個月；虧損是負數';
COMMENT ON COLUMN "export"."v_monthly_bank_asset_qualities"."total_loan_million_ntd" IS '放款總額，百萬元';
COMMENT ON COLUMN "export"."v_monthly_bank_asset_qualities"."non_performing_loan_million_ntd" IS '逾期放款總額，百萬元';
COMMENT ON COLUMN "export"."v_monthly_bank_asset_qualities"."non_performing_loan_ratio_pct" IS '逾放比率，百分比';
COMMENT ON COLUMN "export"."v_monthly_bank_asset_qualities"."loan_loss_allowance_million_ntd" IS '貼現及放款提列的備抵呆帳，百萬元';
COMMENT ON COLUMN "export"."v_monthly_bank_asset_qualities"."allowance_coverage_ratio_pct" IS '備抵呆帳占逾期放款的百分比；沒有逾期放款的是 null';
COMMENT ON COLUMN "export"."v_monthly_bank_asset_qualities"."net_worth_million_ntd" IS '淨值，百萬元';

CREATE TABLE "public"."monthly_credit_card_issuer_statistic" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "issuer_type" TEXT NOT NULL,
    "issuer_name" TEXT NOT NULL,
    "cards_in_circulation" INTEGER NOT NULL,
    "active_cards" INTEGER NOT NULL,
    "cards_issued" INTEGER NOT NULL,
    "cards_cancelled" INTEGER NOT NULL,
    "revolving_balance_million_ntd" INTEGER NOT NULL,
    "spending_million_ntd" INTEGER NOT NULL,
    "cash_advance_million_ntd" INTEGER NOT NULL,
    "overdue_ratio_pct" DECIMAL(10,4) NOT NULL,
    "allowance_adequacy_ratio_pct" DECIMAL(16,4) NOT NULL,
    "write_off_million_ntd" INTEGER NOT NULL,
    "revolving_interest_income_million_ntd" INTEGER NOT NULL,
    "merchant_fee_income_million_ntd" INTEGER NOT NULL,
    "cash_advance_fee_income_million_ntd" INTEGER NOT NULL,
    "merchant_count" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_credit_card_issuer_statistic_pkey" PRIMARY KEY ("year", "month", "issuer_name")
);

CREATE VIEW "export"."v_monthly_credit_card_issuer_statistics" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "issuer_type",
  "issuer_name",
  "cards_in_circulation",
  "active_cards",
  "cards_issued",
  "cards_cancelled",
  "revolving_balance_million_ntd",
  "spending_million_ntd",
  "cash_advance_million_ntd",
  "overdue_ratio_pct",
  "allowance_adequacy_ratio_pct",
  "write_off_million_ntd",
  "revolving_interest_income_million_ntd",
  "merchant_fee_income_million_ntd",
  "cash_advance_fee_income_million_ntd",
  "merchant_count",
  "updated_at"
FROM "public"."monthly_credit_card_issuer_statistic";

COMMENT ON VIEW "export"."v_monthly_credit_card_issuer_statistics" IS
  '每家信用卡發卡機構每月的卡數、簽帳金額、循環信用餘額、逾期和收入（銀行局），2015 年起。只做收單、不發卡的公司，發卡的數字都是 0。環滙亞太、聯合信用卡處理中心、臺灣銀行、土地銀行 2023 年以後有幾個月來源把兩家寫成一列，merchant_count 分不開，是 null，其他欄拆得回來';
COMMENT ON COLUMN "export"."v_monthly_credit_card_issuer_statistics"."year_month" IS '資料月份，存那個月的 1 號';
COMMENT ON COLUMN "export"."v_monthly_credit_card_issuer_statistics"."issuer_type" IS 'domestic_bank 本國銀行；card_company 信用卡公司';
COMMENT ON COLUMN "export"."v_monthly_credit_card_issuer_statistics"."issuer_name" IS '發卡機構簡稱，銀行的寫法跟 v_monthly_bank_asset_qualities.bank_name 相同';
COMMENT ON COLUMN "export"."v_monthly_credit_card_issuer_statistics"."cards_in_circulation" IS '流通卡數，張';
COMMENT ON COLUMN "export"."v_monthly_credit_card_issuer_statistics"."active_cards" IS '有效卡數，張：最近半年刷過的';
COMMENT ON COLUMN "export"."v_monthly_credit_card_issuer_statistics"."cards_issued" IS '本月發卡數，張';
COMMENT ON COLUMN "export"."v_monthly_credit_card_issuer_statistics"."cards_cancelled" IS '本月停卡數，張';
COMMENT ON COLUMN "export"."v_monthly_credit_card_issuer_statistics"."revolving_balance_million_ntd" IS '循環信用餘額，百萬元';
COMMENT ON COLUMN "export"."v_monthly_credit_card_issuer_statistics"."spending_million_ntd" IS '本月簽帳金額，百萬元';
COMMENT ON COLUMN "export"."v_monthly_credit_card_issuer_statistics"."cash_advance_million_ntd" IS '本月預借現金金額，百萬元';
COMMENT ON COLUMN "export"."v_monthly_credit_card_issuer_statistics"."overdue_ratio_pct" IS '逾期三個月以上的帳款占應收帳款餘額（含催收款）的百分比';
COMMENT ON COLUMN "export"."v_monthly_credit_card_issuer_statistics"."allowance_adequacy_ratio_pct" IS '備抵呆帳提足率，百分比：實際提的備抵呆帳占依規定應提的';
COMMENT ON COLUMN "export"."v_monthly_credit_card_issuer_statistics"."write_off_million_ntd" IS '本月轉銷呆帳金額，百萬元；有收回時會是負數';
COMMENT ON COLUMN "export"."v_monthly_credit_card_issuer_statistics"."revolving_interest_income_million_ntd" IS '循環信用利息收入，百萬元';
COMMENT ON COLUMN "export"."v_monthly_credit_card_issuer_statistics"."merchant_fee_income_million_ntd" IS '簽帳手續費收入，百萬元';
COMMENT ON COLUMN "export"."v_monthly_credit_card_issuer_statistics"."cash_advance_fee_income_million_ntd" IS '預借現金手續費收入，百萬元';
COMMENT ON COLUMN "export"."v_monthly_credit_card_issuer_statistics"."merchant_count" IS '收單特約商店家數；來源兩家寫成一列、分不開的是 null';

CREATE TABLE "public"."credit_card_issuer_term" (
    "data_date" DATE NOT NULL,
    "issuer_name" TEXT NOT NULL,
    "average_revolving_rate_pct" DECIMAL(10,4) NOT NULL,
    "median_revolving_rate_pct" DECIMAL(10,4) NOT NULL,
    "mode_revolving_rate_pct" DECIMAL(10,4) NOT NULL,
    "rate_review_frequency" TEXT,
    "annual_fee_terms" TEXT NOT NULL,
    "interest_start_terms" TEXT NOT NULL,
    "cash_advance_fee_terms" TEXT NOT NULL,
    "foreign_transaction_fee_terms" TEXT NOT NULL,
    "late_payment_penalty_terms" TEXT NOT NULL,
    "lost_card_fee_terms" TEXT NOT NULL,
    "overpayment_refund_fee_terms" TEXT NOT NULL,
    "cash_advance_installment_terms" TEXT,
    "purchase_installment_terms" TEXT,
    "statement_installment_terms" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "credit_card_issuer_term_pkey" PRIMARY KEY ("data_date", "issuer_name")
);

CREATE VIEW "export"."v_credit_card_issuer_terms" AS
SELECT
  "data_date",
  "issuer_name",
  "average_revolving_rate_pct",
  "median_revolving_rate_pct",
  "mode_revolving_rate_pct",
  "rate_review_frequency",
  "annual_fee_terms",
  "interest_start_terms",
  "cash_advance_fee_terms",
  "foreign_transaction_fee_terms",
  "late_payment_penalty_terms",
  "lost_card_fee_terms",
  "overpayment_refund_fee_terms",
  "cash_advance_installment_terms",
  "purchase_installment_terms",
  "statement_installment_terms",
  "updated_at"
FROM "public"."credit_card_issuer_term";

COMMENT ON VIEW "export"."v_credit_card_issuer_terms" IS
  '每家信用卡發卡機構的循環信用利率摘要和各項收費（銀行公會彙整、銀行局公布），一版一家一列。_terms 結尾的是來源原文，沒有整理成數字。來源不定期換版、只放最新一版，2025-07-21 這一版起累積；實際以各家公告為準';
COMMENT ON COLUMN "export"."v_credit_card_issuer_terms"."data_date" IS '這一版的資料日期';
COMMENT ON COLUMN "export"."v_credit_card_issuer_terms"."issuer_name" IS '發卡機構簡稱，寫法同 v_monthly_credit_card_issuer_statistics.issuer_name';
COMMENT ON COLUMN "export"."v_credit_card_issuer_terms"."average_revolving_rate_pct" IS '全體持卡人循環信用利率的平均數，年利率百分比';
COMMENT ON COLUMN "export"."v_credit_card_issuer_terms"."median_revolving_rate_pct" IS '中位數，年利率百分比';
COMMENT ON COLUMN "export"."v_credit_card_issuer_terms"."mode_revolving_rate_pct" IS '眾數，年利率百分比';
COMMENT ON COLUMN "export"."v_credit_card_issuer_terms"."rate_review_frequency" IS '多久檢視一次持卡人的利率，原文；來源沒填的是 null';
COMMENT ON COLUMN "export"."v_credit_card_issuer_terms"."annual_fee_terms" IS '年費，原文';
COMMENT ON COLUMN "export"."v_credit_card_issuer_terms"."interest_start_terms" IS '循環利息從哪一天起算，原文';
COMMENT ON COLUMN "export"."v_credit_card_issuer_terms"."cash_advance_fee_terms" IS '預借現金手續費，原文';
COMMENT ON COLUMN "export"."v_credit_card_issuer_terms"."foreign_transaction_fee_terms" IS '國外交易手續費，原文';
COMMENT ON COLUMN "export"."v_credit_card_issuer_terms"."late_payment_penalty_terms" IS '違約金（逾期手續費），原文';
COMMENT ON COLUMN "export"."v_credit_card_issuer_terms"."lost_card_fee_terms" IS '掛失手續費，原文';
COMMENT ON COLUMN "export"."v_credit_card_issuer_terms"."overpayment_refund_fee_terms" IS '溢繳款退還手續費，原文';
COMMENT ON COLUMN "export"."v_credit_card_issuer_terms"."cash_advance_installment_terms" IS '預借現金分期的手續費，原文；沒有分期資料的公司是 null';
COMMENT ON COLUMN "export"."v_credit_card_issuer_terms"."purchase_installment_terms" IS '消費分期的手續費，原文；同上';
COMMENT ON COLUMN "export"."v_credit_card_issuer_terms"."statement_installment_terms" IS '帳單分期的手續費，原文；同上';

CREATE TABLE "public"."credit_card_revolving_rate_tier" (
    "data_date" DATE NOT NULL,
    "issuer_name" TEXT NOT NULL,
    "card_type" TEXT NOT NULL,
    "tier_ordinal" INTEGER NOT NULL,
    "rate_plan" TEXT NOT NULL,
    "rate_from_pct" DECIMAL(10,4) NOT NULL,
    "rate_to_pct" DECIMAL(10,4) NOT NULL,
    "account_count" INTEGER NOT NULL,
    "account_share_pct" DECIMAL(10,4) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "credit_card_revolving_rate_tier_pkey" PRIMARY KEY ("data_date", "issuer_name", "card_type", "tier_ordinal")
);

CREATE VIEW "export"."v_credit_card_revolving_rate_tiers" AS
SELECT
  "data_date",
  "issuer_name",
  "card_type",
  "tier_ordinal",
  "rate_plan",
  "rate_from_pct",
  "rate_to_pct",
  "account_count",
  "account_share_pct",
  "updated_at"
FROM "public"."credit_card_revolving_rate_tier";

COMMENT ON VIEW "export"."v_credit_card_revolving_rate_tiers" IS
  '每家信用卡發卡機構每一級循環信用利率各有多少戶，一級一列；從來源的一格文字拆出來的，每家的占比加起來核過是 100%。同一版的摘要在 v_credit_card_issuer_terms';
COMMENT ON COLUMN "export"."v_credit_card_revolving_rate_tiers"."data_date" IS '這一版的資料日期';
COMMENT ON COLUMN "export"."v_credit_card_revolving_rate_tiers"."issuer_name" IS '發卡機構簡稱，同 v_credit_card_issuer_terms';
COMMENT ON COLUMN "export"."v_credit_card_revolving_rate_tiers"."card_type" IS 'general 一般卡；business 商務卡（只有華南、彰化分開列）';
COMMENT ON COLUMN "export"."v_credit_card_revolving_rate_tiers"."tier_ordinal" IS '第幾列，照來源順序，從 1 開始';
COMMENT ON COLUMN "export"."v_credit_card_revolving_rate_tiers"."rate_plan" IS 'standard 一般利率；promotional 專案利率';
COMMENT ON COLUMN "export"."v_credit_card_revolving_rate_tiers"."rate_from_pct" IS '利率，年利率百分比；來源寫區間的是下限';
COMMENT ON COLUMN "export"."v_credit_card_revolving_rate_tiers"."rate_to_pct" IS '利率，年利率百分比；不是區間的跟 rate_from_pct 相同';
COMMENT ON COLUMN "export"."v_credit_card_revolving_rate_tiers"."account_count" IS '適用的戶數';
COMMENT ON COLUMN "export"."v_credit_card_revolving_rate_tiers"."account_share_pct" IS '占全部戶數的百分比；分一般卡、商務卡的彰化銀行，兩種各自加到 100%';

COMMIT;
