-- 退休金八支、平均餘命一支、保險市場兩支、稅收一支、所得和稅率四支、地價兩支（使用者 2026-12-26 決定收）。新表、新 view，不動既有的。
BEGIN;
SET LOCAL lock_timeout = '3s';

CREATE TABLE "public"."monthly_national_pension_fund_return" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "fund_size_ntd" DECIMAL(20,0) NOT NULL,
    "ytd_income_ntd" DECIMAL(20,0) NOT NULL,
    "ytd_return_rate_percent" DECIMAL(10,4) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_national_pension_fund_return_pkey" PRIMARY KEY ("year","month")
);

CREATE VIEW "export"."v_monthly_national_pension_fund_returns" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "fund_size_ntd",
  "ytd_income_ntd",
  "ytd_return_rate_percent" AS "ytd_return_rate_pct",
  "updated_at"
FROM "public"."monthly_national_pension_fund_return";

COMMENT ON VIEW "export"."v_monthly_national_pension_fund_returns" IS
  '國民年金保險基金每月的規模和當年累計收益率（勞動部勞動基金運用局，data.gov.tw 31705），一個月一列。來源只有最近約 13 個月，2025-10 起累積。由 pension 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_national_pension_fund_returns"."fund_size_ntd" IS '基金運用餘額，新台幣元';
COMMENT ON COLUMN "export"."v_monthly_national_pension_fund_returns"."ytd_income_ntd" IS '當年 1 月累計到這個月的收益，元';
COMMENT ON COLUMN "export"."v_monthly_national_pension_fund_returns"."ytd_return_rate_pct" IS '當年 1 月累計到這個月的收益率，%；每年 1 月重新算，12 月那列就是全年';

CREATE TABLE "public"."labor_insurance_salary_grade" (
    "effective_from" DATE NOT NULL,
    "effective_to" DATE,
    "grade" INTEGER NOT NULL,
    "monthly_insured_salary_ntd" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "labor_insurance_salary_grade_pkey" PRIMARY KEY ("effective_from","grade")
);

CREATE VIEW "export"."v_labor_insurance_salary_grades" AS
SELECT
  "effective_from",
  "effective_to",
  "grade",
  "monthly_insured_salary_ntd",
  "updated_at"
FROM "public"."labor_insurance_salary_grade";

COMMENT ON VIEW "export"."v_labor_insurance_salary_grades" IS
  '勞工保險投保薪資分級表，歷年全部版本（勞保局，data.gov.tw 45940），一個（effective_from, grade）一列，1956-06 起。算勞保年金要用的最高 60 個月平均投保薪資以這張表的級距為準。是一般勞工的表，部分工時、職訓、庇護性就業者另有更低的級距，沒有收。由 pension 匯入寫。';
COMMENT ON COLUMN "export"."v_labor_insurance_salary_grades"."effective_from" IS '開始適用的日期';
COMMENT ON COLUMN "export"."v_labor_insurance_salary_grades"."effective_to" IS '最後適用的日期；null 是現在還適用';
COMMENT ON COLUMN "export"."v_labor_insurance_salary_grades"."grade" IS '級數';
COMMENT ON COLUMN "export"."v_labor_insurance_salary_grades"."monthly_insured_salary_ntd" IS '月投保薪資，新台幣元';

CREATE TABLE "public"."labor_pension_contribution_grade" (
    "effective_from" DATE NOT NULL,
    "effective_to" DATE,
    "grade" INTEGER NOT NULL,
    "monthly_contribution_wage_ntd" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "labor_pension_contribution_grade_pkey" PRIMARY KEY ("effective_from","grade")
);

CREATE VIEW "export"."v_labor_pension_contribution_grades" AS
SELECT
  "effective_from",
  "effective_to",
  "grade",
  "monthly_contribution_wage_ntd",
  "updated_at"
FROM "public"."labor_pension_contribution_grade";

COMMENT ON VIEW "export"."v_labor_pension_contribution_grades" IS
  '勞工退休金月提繳分級表，歷年全部版本（勞保局，data.gov.tw 13335），一個（effective_from, grade）一列，2005-07 起。由 pension 匯入寫。';
COMMENT ON COLUMN "export"."v_labor_pension_contribution_grades"."effective_from" IS '開始適用的日期';
COMMENT ON COLUMN "export"."v_labor_pension_contribution_grades"."effective_to" IS '最後適用的日期；null 是現在還適用';
COMMENT ON COLUMN "export"."v_labor_pension_contribution_grades"."grade" IS '級數';
COMMENT ON COLUMN "export"."v_labor_pension_contribution_grades"."monthly_contribution_wage_ntd" IS '月提繳工資，新台幣元；雇主每月至少提繳這個金額的 6%';

CREATE TABLE "public"."national_pension_premium" (
    "effective_from" DATE NOT NULL,
    "effective_to" DATE,
    "monthly_insured_amount_ntd" INTEGER NOT NULL,
    "premium_rate_percent" DECIMAL(6,3) NOT NULL,
    "general_premium_ntd" INTEGER NOT NULL,
    "light_relief_premium_ntd" INTEGER NOT NULL,
    "moderate_relief_premium_ntd" INTEGER NOT NULL,
    "full_relief_premium_ntd" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "national_pension_premium_pkey" PRIMARY KEY ("effective_from")
);

CREATE VIEW "export"."v_national_pension_premiums" AS
SELECT
  "effective_from",
  "effective_to",
  "monthly_insured_amount_ntd",
  "premium_rate_percent" AS "premium_rate_pct",
  "general_premium_ntd",
  "light_relief_premium_ntd",
  "moderate_relief_premium_ntd",
  "full_relief_premium_ntd",
  "updated_at"
FROM "public"."national_pension_premium";

COMMENT ON VIEW "export"."v_national_pension_premiums" IS
  '國民年金歷年的月投保金額、費率和每月自付保險費（勞保局，data.gov.tw 36841），一段適用期間一列，2008-10 起。由 pension 匯入寫。';
COMMENT ON COLUMN "export"."v_national_pension_premiums"."effective_from" IS '開始適用的日期';
COMMENT ON COLUMN "export"."v_national_pension_premiums"."effective_to" IS '最後適用的日期；null 是現在還適用';
COMMENT ON COLUMN "export"."v_national_pension_premiums"."monthly_insured_amount_ntd" IS '月投保金額，新台幣元；老年年金也用它算';
COMMENT ON COLUMN "export"."v_national_pension_premiums"."premium_rate_pct" IS '保險費率，%（1 = 1%）';
COMMENT ON COLUMN "export"."v_national_pension_premiums"."general_premium_ntd" IS '一般民眾每月自付保險費，元';
COMMENT ON COLUMN "export"."v_national_pension_premiums"."light_relief_premium_ntd" IS '所得未達最低生活費 2 倍，或輕度身心障礙者，每月自付，元';
COMMENT ON COLUMN "export"."v_national_pension_premiums"."moderate_relief_premium_ntd" IS '所得未達最低生活費 1.5 倍、中低收入戶，或中度身心障礙者，每月自付，元';
COMMENT ON COLUMN "export"."v_national_pension_premiums"."full_relief_premium_ntd" IS '低收入戶，或重度以上身心障礙者，每月自付，元；0 是全額補助';

CREATE TABLE "public"."national_pension_supplement" (
    "effective_from" DATE NOT NULL,
    "effective_to" DATE,
    "monthly_supplement_ntd" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "national_pension_supplement_pkey" PRIMARY KEY ("effective_from")
);

CREATE VIEW "export"."v_national_pension_supplements" AS
SELECT
  "effective_from",
  "effective_to",
  "monthly_supplement_ntd",
  "updated_at"
FROM "public"."national_pension_supplement";

COMMENT ON VIEW "export"."v_national_pension_supplements" IS
  '國民年金老年年金給付的每月加計金額（勞保局，data.gov.tw 164025），一段適用期間一列，2008-10 起，約四年調一次。由 pension 匯入寫。';
COMMENT ON COLUMN "export"."v_national_pension_supplements"."effective_from" IS '開始適用的日期';
COMMENT ON COLUMN "export"."v_national_pension_supplements"."effective_to" IS '最後適用的日期；null 是現在還適用';
COMMENT ON COLUMN "export"."v_national_pension_supplements"."monthly_supplement_ntd" IS '每月加計金額，新台幣元（老年年金 A 式的加計數）';

CREATE TABLE "public"."monthly_labor_pension_guaranteed_return" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "guaranteed_return_rate_percent" DECIMAL(8,4) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_labor_pension_guaranteed_return_pkey" PRIMARY KEY ("year","month")
);

CREATE VIEW "export"."v_monthly_labor_pension_guaranteed_returns" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "guaranteed_return_rate_percent" AS "guaranteed_return_rate_pct",
  "updated_at"
FROM "public"."monthly_labor_pension_guaranteed_return";

COMMENT ON VIEW "export"."v_monthly_labor_pension_guaranteed_returns" IS
  '勞退新制的最低保證收益率（勞動部勞動基金運用局，data.gov.tw 6058），一個月一列，2005-08 起，每月第一個營業日公告當月。領的時候累積收益不到這個，差額國庫補足。由 pension 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_labor_pension_guaranteed_returns"."guaranteed_return_rate_pct" IS '年率，%；當地銀行二年定期存款利率算出來的';

CREATE TABLE "public"."annual_labor_pension_claim" (
    "year" INTEGER NOT NULL,
    "amount_from_ntd" INTEGER NOT NULL,
    "amount_to_ntd" INTEGER,
    "lump_sum_count" INTEGER NOT NULL,
    "renewed_lump_sum_count" INTEGER NOT NULL,
    "survivor_count" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "annual_labor_pension_claim_pkey" PRIMARY KEY ("year","amount_from_ntd")
);

CREATE VIEW "export"."v_annual_labor_pension_claims" AS
SELECT
  "year",
  "amount_from_ntd",
  "amount_to_ntd",
  "lump_sum_count",
  "renewed_lump_sum_count",
  "survivor_count",
  "updated_at"
FROM "public"."annual_labor_pension_claim";

COMMENT ON VIEW "export"."v_annual_labor_pension_claims" IS
  '勞工退休金（新制）一年裡實際核發的金額分布（勞保局，data.gov.tw 34059），一個（year, amount_from_ntd）一列。來源只有最近一年，2025 年起累積。級距寬度不一樣，100 萬以上變寬，畫圖要換算。不含月退休金。由 pension 匯入寫。';
COMMENT ON COLUMN "export"."v_annual_labor_pension_claims"."year" IS '西元年';
COMMENT ON COLUMN "export"."v_annual_labor_pension_claims"."amount_from_ntd" IS '金額級距下限，新台幣元';
COMMENT ON COLUMN "export"."v_annual_labor_pension_claims"."amount_to_ntd" IS '級距上限（含），元；null 是沒有上限';
COMMENT ON COLUMN "export"."v_annual_labor_pension_claims"."lump_sum_count" IS '一次退休金的件數';
COMMENT ON COLUMN "export"."v_annual_labor_pension_claims"."renewed_lump_sum_count" IS '續提退休金的件數：領過之後繼續工作、再領的，金額本來就小';
COMMENT ON COLUMN "export"."v_annual_labor_pension_claims"."survivor_count" IS '遺屬或指定請領人領的件數';

CREATE TABLE "public"."annual_labor_pension_wage" (
    "year" INTEGER NOT NULL,
    "age_group" TEXT NOT NULL,
    "average_contribution_wage_ntd" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "annual_labor_pension_wage_pkey" PRIMARY KEY ("year","age_group")
);

CREATE VIEW "export"."v_annual_labor_pension_wages_by_age" AS
SELECT
  "year",
  "age_group",
  "average_contribution_wage_ntd",
  "updated_at"
FROM "public"."annual_labor_pension_wage";

COMMENT ON VIEW "export"."v_annual_labor_pension_wages_by_age" IS
  '各年齡勞工的勞退平均月提繳工資（勞保局，data.gov.tw 46103），一個（year, age_group）一列，2005 年起。可以當同年齡薪水的參考，但不等於實際薪水。由 pension 匯入寫。';
COMMENT ON COLUMN "export"."v_annual_labor_pension_wages_by_age"."year" IS '西元年';
COMMENT ON COLUMN "export"."v_annual_labor_pension_wages_by_age"."age_group" IS 'age_15_under（未滿 15 歲）、age_15_19～age_60_64 五歲一組、age_65_over';
COMMENT ON COLUMN "export"."v_annual_labor_pension_wages_by_age"."average_contribution_wage_ntd" IS '平均月提繳工資，新台幣元；有上限（目前 15 萬），而且是照級距申報，會比實際薪水低一些';

CREATE TABLE "public"."annual_life_expectancy" (
    "year" INTEGER NOT NULL,
    "age" INTEGER NOT NULL,
    "life_expectancy_years" DECIMAL(5,2),
    "male_life_expectancy_years" DECIMAL(5,2) NOT NULL,
    "female_life_expectancy_years" DECIMAL(5,2) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "annual_life_expectancy_pkey" PRIMARY KEY ("year","age")
);

CREATE VIEW "export"."v_annual_life_expectancies" AS
SELECT
  "year",
  "age",
  "life_expectancy_years",
  "male_life_expectancy_years",
  "female_life_expectancy_years",
  "updated_at"
FROM "public"."annual_life_expectancy";

COMMENT ON VIEW "export"."v_annual_life_expectancies" IS
  '臺灣地區各年齡的平均餘命（內政部，data.gov.tw 14250），一個（year, age）一列，1970 年起。是照當年死亡率算的，沒有預測以後會更長壽，拿來算退休金要用幾年時會偏短。由 annual-life-expectancy 匯入寫。';
COMMENT ON COLUMN "export"."v_annual_life_expectancies"."year" IS '西元年';
COMMENT ON COLUMN "export"."v_annual_life_expectancies"."age" IS '0～85 歲；0 是出生時，85 是 85 歲以上';
COMMENT ON COLUMN "export"."v_annual_life_expectancies"."life_expectancy_years" IS '不分性別，平均還能活幾年；早年是 null，來源沒有給';
COMMENT ON COLUMN "export"."v_annual_life_expectancies"."male_life_expectancy_years" IS '男性平均還能活幾年';
COMMENT ON COLUMN "export"."v_annual_life_expectancies"."female_life_expectancy_years" IS '女性平均還能活幾年';

CREATE TABLE "public"."monthly_insurance_market" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "insurance_type" TEXT NOT NULL,
    "measure" TEXT NOT NULL,
    "insurance_line" TEXT NOT NULL,
    "amount_million_ntd" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_insurance_market_pkey" PRIMARY KEY ("year","month","insurance_type","measure","insurance_line")
);

CREATE VIEW "export"."v_monthly_insurance_market_totals" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "insurance_type",
  "measure",
  "insurance_line",
  "amount_million_ntd",
  "updated_at"
FROM "public"."monthly_insurance_market";

COMMENT ON VIEW "export"."v_monthly_insurance_market_totals" IS
  '全體保險業每月的保費收入和理賠給付，按險種分（保險事業發展中心，data.gov.tw 104113、104127、104086、104111），一個（月份, insurance_type, measure, insurance_line）一列，2008-01 起。沒有合計列，加總就是（匯入時核對過）。團體年金 2016-06 起。約晚兩個半月公布。由 monthly-insurance-market 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_insurance_market_totals"."insurance_type" IS 'life 人身保險、non_life 財產保險';
COMMENT ON COLUMN "export"."v_monthly_insurance_market_totals"."measure" IS 'premium 保費收入、claims 保險給付（人身）或保險賠款（財產）';
COMMENT ON COLUMN "export"."v_monthly_insurance_market_totals"."insurance_line" IS 'life：individual_／group_ 開頭是個人／團體，後面 life 壽險、health 健康險、accident 傷害險、annuity 年金；non_life：fire 火災（含住宅地震）、marine 海上、auto 汽車（含強制險）、aviation 航空、engineering 工程、liability 責任、credit_guarantee 信用保證、accident 傷害、health 健康、other 其他';
COMMENT ON COLUMN "export"."v_monthly_insurance_market_totals"."amount_million_ntd" IS '新台幣百萬元；沖回時是負的';

CREATE TABLE "public"."annual_insurance_market_indicator" (
    "year" INTEGER NOT NULL,
    "premium_per_capita_ntd" INTEGER NOT NULL,
    "non_life_premium_per_capita_ntd" INTEGER NOT NULL,
    "life_premium_per_capita_ntd" INTEGER NOT NULL,
    "premium_to_gdp_percent" DECIMAL(6,2) NOT NULL,
    "non_life_premium_to_gdp_percent" DECIMAL(6,2) NOT NULL,
    "life_premium_to_gdp_percent" DECIMAL(6,2) NOT NULL,
    "policies_per_population_percent" DECIMAL(8,2),
    "insured_amount_to_income_percent" DECIMAL(8,2),
    "average_dividend_rate_percent" DECIMAL(6,3),
    "persistency_13m_count_percent" DECIMAL(6,2),
    "persistency_13m_amount_percent" DECIMAL(6,2),
    "persistency_25m_count_percent" DECIMAL(6,2),
    "persistency_25m_amount_percent" DECIMAL(6,2),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "annual_insurance_market_indicator_pkey" PRIMARY KEY ("year")
);

CREATE VIEW "export"."v_annual_insurance_market_indicators" AS
SELECT
  "year",
  "premium_per_capita_ntd",
  "non_life_premium_per_capita_ntd",
  "life_premium_per_capita_ntd",
  "premium_to_gdp_percent" AS "premium_to_gdp_pct",
  "non_life_premium_to_gdp_percent" AS "non_life_premium_to_gdp_pct",
  "life_premium_to_gdp_percent" AS "life_premium_to_gdp_pct",
  "policies_per_population_percent" AS "policies_per_population_pct",
  "insured_amount_to_income_percent" AS "insured_amount_to_income_pct",
  "average_dividend_rate_percent" AS "average_dividend_rate_pct",
  "persistency_13m_count_percent" AS "persistency_13m_count_pct",
  "persistency_13m_amount_percent" AS "persistency_13m_amount_pct",
  "persistency_25m_count_percent" AS "persistency_25m_count_pct",
  "persistency_25m_amount_percent" AS "persistency_25m_amount_pct",
  "updated_at"
FROM "public"."annual_insurance_market_indicator";

COMMENT ON VIEW "export"."v_annual_insurance_market_indicators" IS
  '全體保險業的年度指標：每人平均保費、保費占 GDP、投保率、保單繼續率（保險事業發展中心，data.gov.tw 13514、13519），一年一列，2002 年起。由 monthly-insurance-market 匯入寫。';
COMMENT ON COLUMN "export"."v_annual_insurance_market_indicators"."year" IS '西元年';
COMMENT ON COLUMN "export"."v_annual_insurance_market_indicators"."premium_per_capita_ntd" IS '保險密度：平均每人一年繳多少保費，新台幣元';
COMMENT ON COLUMN "export"."v_annual_insurance_market_indicators"."non_life_premium_per_capita_ntd" IS '其中財產保險，元';
COMMENT ON COLUMN "export"."v_annual_insurance_market_indicators"."life_premium_per_capita_ntd" IS '其中人身保險，元';
COMMENT ON COLUMN "export"."v_annual_insurance_market_indicators"."premium_to_gdp_pct" IS '保險滲透度：保費占 GDP 的 %';
COMMENT ON COLUMN "export"."v_annual_insurance_market_indicators"."non_life_premium_to_gdp_pct" IS '其中財產保險，%';
COMMENT ON COLUMN "export"."v_annual_insurance_market_indicators"."life_premium_to_gdp_pct" IS '其中人身保險，%';
COMMENT ON COLUMN "export"."v_annual_insurance_market_indicators"."policies_per_population_pct" IS '投保率：壽險和年金有效契約件數占人口的 %，260% 就是平均每人 2.6 張；null 是還沒公布';
COMMENT ON COLUMN "export"."v_annual_insurance_market_indicators"."insured_amount_to_income_pct" IS '普及率：壽險和年金有效保額占國民所得的 %；null 是還沒公布';
COMMENT ON COLUMN "export"."v_annual_insurance_market_indicators"."average_dividend_rate_pct" IS '壽險平均分紅利率，%';
COMMENT ON COLUMN "export"."v_annual_insurance_market_indicators"."persistency_13m_count_pct" IS '第 13 個月還在繳的保單比例，按件數，%；2004 年起';
COMMENT ON COLUMN "export"."v_annual_insurance_market_indicators"."persistency_13m_amount_pct" IS '同上，按保額';
COMMENT ON COLUMN "export"."v_annual_insurance_market_indicators"."persistency_25m_count_pct" IS '第 25 個月還在繳的保單比例，按件數，%；2004 年起';
COMMENT ON COLUMN "export"."v_annual_insurance_market_indicators"."persistency_25m_amount_pct" IS '同上，按保額';

CREATE TABLE "public"."monthly_tax_revenue" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "region_name" TEXT NOT NULL,
    "county_code" TEXT,
    "tax_item" TEXT NOT NULL,
    "amount_thousand_ntd" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_tax_revenue_pkey" PRIMARY KEY ("year","month","region_name","tax_item")
);

CREATE VIEW "export"."v_monthly_tax_revenues_by_county" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "region_name",
  "county_code",
  "tax_item",
  "amount_thousand_ntd",
  (make_date("year", "month", 1) + INTERVAL '1 month 19 days')::date AS "estimated_announcement_date",
  "updated_at"
FROM "public"."monthly_tax_revenue";

COMMENT ON VIEW "export"."v_monthly_tax_revenues_by_county" IS
  '各縣市每月的賦稅收入，按稅目分（財政部統計處，data.gov.tw 6742），一個（月份, region_name, tax_item）一列，2001-01 起。是稽徵機關收到的地方，不是賺到錢或消費的地方，國稅尤其會集中在公司登記地；土地增值稅、契稅、房屋稅、地價稅是房地所在地。沒有全國列，加總就是（匯入時核對過等於官方合計）。2003-10 的 total、business_tax、commodity_tax、tobacco_alcohol_tax 來源分區數字錯誤，沒有收。由 monthly-tax-revenue 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_tax_revenues_by_county"."region_name" IS '22 縣市，加「其他」（關稅等不分縣市的）';
COMMENT ON COLUMN "export"."v_monthly_tax_revenues_by_county"."county_code" IS '縣市的英文字母代碼，跟 v_monthly_new_mortgages_by_county 相同；「其他」是 null';
COMMENT ON COLUMN "export"."v_monthly_tax_revenues_by_county"."tax_item" IS 'total 全部稅收；房地產：land_value_increment_tax 土地增值稅、deed_tax 契稅、real_estate_income_tax 房地合一稅（後面加 _corporate 營利事業、_individual 個人）、house_tax 房屋稅、land_value_tax 地價稅；所得：individual_income_tax 綜所稅、corporate_income_tax 營所稅；證券：securities_transaction_tax 證交稅、futures_transaction_tax 期交稅；estate_tax 遺產稅、gift_tax 贈與稅；其他：business_tax 營業稅、commodity_tax 貨物稅、tobacco_alcohol_tax 菸酒稅、customs_duty 關稅、vehicle_license_tax 使用牌照稅、stamp_tax 印花稅、amusement_tax 娛樂稅、luxury_tax 特種貨物及勞務稅。total 還包含沒有列出的小稅目；房地合一稅已經含在所得稅裡，不要再加一次';
COMMENT ON COLUMN "export"."v_monthly_tax_revenues_by_county"."amount_thousand_ntd" IS '實徵淨額，新台幣千元；退稅比徵起多時是負的';
COMMENT ON COLUMN "export"."v_monthly_tax_revenues_by_county"."estimated_announcement_date" IS '推估公告日，不是真的公告日：次月 20 日。財政部約次月 10 日發布；更早年度的實際公告日沒有紀錄';

CREATE TABLE "public"."annual_village_income" (
    "year" INTEGER NOT NULL,
    "county_code" TEXT NOT NULL,
    "county_name" TEXT NOT NULL,
    "township_name" TEXT NOT NULL,
    "village_name" TEXT NOT NULL,
    "tax_unit_count" INTEGER NOT NULL,
    "total_income_thousand_ntd" DECIMAL(20,0) NOT NULL,
    "average_income_thousand_ntd" INTEGER NOT NULL,
    "median_income_thousand_ntd" INTEGER NOT NULL,
    "p25_income_thousand_ntd" INTEGER NOT NULL,
    "p75_income_thousand_ntd" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "annual_village_income_pkey" PRIMARY KEY ("year","county_code","township_name","village_name")
);

CREATE VIEW "export"."v_annual_village_incomes" AS
SELECT
  "year",
  "county_code",
  "county_name",
  "township_name",
  "village_name",
  "tax_unit_count",
  "total_income_thousand_ntd",
  "average_income_thousand_ntd",
  "median_income_thousand_ntd",
  "p25_income_thousand_ntd",
  "p75_income_thousand_ntd",
  "updated_at"
FROM "public"."annual_village_income";

COMMENT ON VIEW "export"."v_annual_village_incomes" IS
  '各村里每戶申報的綜合所得：平均、中位數、第 25 和第 75 百分位（財政部財政資訊中心，data.gov.tw 103066），一個（year, county_code, township_name, village_name）一列，2012 年起。是報稅資料，不含免稅所得、分離課稅的利息和政府補助，沒報稅的家戶不在內。由 annual-income-tax 匯入寫。';
COMMENT ON COLUMN "export"."v_annual_village_incomes"."year" IS '西元年，所得年度；隔兩年的 8 月左右才公布';
COMMENT ON COLUMN "export"."v_annual_village_incomes"."county_code" IS '縣市的英文字母代碼，跟 v_monthly_new_mortgages_by_county 相同';
COMMENT ON COLUMN "export"."v_annual_village_incomes"."township_name" IS '鄉鎮市區名稱';
COMMENT ON COLUMN "export"."v_annual_village_incomes"."village_name" IS '村里名稱；「合計」是整個鄉鎮市區，「其他」是對不到村里的，加總時不要重複算';
COMMENT ON COLUMN "export"."v_annual_village_incomes"."tax_unit_count" IS '納稅單位，戶';
COMMENT ON COLUMN "export"."v_annual_village_incomes"."total_income_thousand_ntd" IS '綜合所得總額，新台幣千元';
COMMENT ON COLUMN "export"."v_annual_village_incomes"."average_income_thousand_ntd" IS '每戶平均，千元；會被少數高所得戶拉高';
COMMENT ON COLUMN "export"."v_annual_village_incomes"."median_income_thousand_ntd" IS '每戶中位數，千元';
COMMENT ON COLUMN "export"."v_annual_village_incomes"."p25_income_thousand_ntd" IS '第 25 百分位，千元';
COMMENT ON COLUMN "export"."v_annual_village_incomes"."p75_income_thousand_ntd" IS '第 75 百分位，千元';

CREATE TABLE "public"."annual_income_tax_by_group" (
    "year" INTEGER NOT NULL,
    "group_type" TEXT NOT NULL,
    "group_order" INTEGER NOT NULL,
    "group_key" TEXT NOT NULL,
    "net_income_from_ntd" INTEGER,
    "net_income_to_ntd" INTEGER,
    "tax_unit_count" INTEGER NOT NULL,
    "gross_income_thousand_ntd" DECIMAL(20,0) NOT NULL,
    "net_income_thousand_ntd" DECIMAL(20,0) NOT NULL,
    "tax_payable_thousand_ntd" DECIMAL(20,0) NOT NULL,
    "average_tax_rate_percent" DECIMAL(6,2) NOT NULL,
    "effective_tax_rate_percent" DECIMAL(6,2) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "annual_income_tax_by_group_pkey" PRIMARY KEY ("year","group_type","group_order")
);

CREATE VIEW "export"."v_annual_income_tax_by_group" AS
SELECT
  "year",
  "group_type",
  "group_order",
  "group_key",
  "net_income_from_ntd",
  "net_income_to_ntd",
  "tax_unit_count",
  "gross_income_thousand_ntd",
  "net_income_thousand_ntd",
  "tax_payable_thousand_ntd",
  "average_tax_rate_percent" AS "average_tax_rate_pct",
  "effective_tax_rate_percent" AS "effective_tax_rate_pct",
  "updated_at"
FROM "public"."annual_income_tax_by_group";

COMMENT ON VIEW "export"."v_annual_income_tax_by_group" IS
  '綜合所得稅的所得和稅負，按所得 20 等分、所得淨額級距或年齡分（財政部財政資訊中心，data.gov.tw 17935、8391、17873），一個（year, group_type, group_order）一列，2012 年起。股利選擇分開計稅的不在內。由 annual-income-tax 匯入寫。';
COMMENT ON COLUMN "export"."v_annual_income_tax_by_group"."year" IS '西元年，所得年度；隔兩年的 8 月左右才公布';
COMMENT ON COLUMN "export"."v_annual_income_tax_by_group"."group_type" IS 'income_ventile 按所得總額排序分 20 等分、net_income_bracket 所得淨額級距（切點就是那一年的課稅級距）、age 納稅義務人年齡。三種是同一批人的不同分法，不能相加';
COMMENT ON COLUMN "export"."v_annual_income_tax_by_group"."group_order" IS '由低到高 1、2、3…';
COMMENT ON COLUMN "export"."v_annual_income_tax_by_group"."group_key" IS 'ventile_1～ventile_20；no_taxable_income 或「下限_上限」元；age_20_under～age_60_over、other';
COMMENT ON COLUMN "export"."v_annual_income_tax_by_group"."net_income_from_ntd" IS '所得淨額級距下限，新台幣元；只有 net_income_bracket 有';
COMMENT ON COLUMN "export"."v_annual_income_tax_by_group"."net_income_to_ntd" IS '所得淨額級距上限，元；null 是沒有上限，或不是這種分法';
COMMENT ON COLUMN "export"."v_annual_income_tax_by_group"."tax_unit_count" IS '納稅單位，戶';
COMMENT ON COLUMN "export"."v_annual_income_tax_by_group"."gross_income_thousand_ntd" IS '綜合所得總額，千元';
COMMENT ON COLUMN "export"."v_annual_income_tax_by_group"."net_income_thousand_ntd" IS '所得淨額（扣掉免稅額、扣除額），千元';
COMMENT ON COLUMN "export"."v_annual_income_tax_by_group"."tax_payable_thousand_ntd" IS '應納稅額，千元';
COMMENT ON COLUMN "export"."v_annual_income_tax_by_group"."average_tax_rate_pct" IS '應納稅額占所得淨額，%';
COMMENT ON COLUMN "export"."v_annual_income_tax_by_group"."effective_tax_rate_pct" IS '應納稅額占所得總額，%';

CREATE TABLE "public"."estate_gift_tax_bracket" (
    "tax_type" TEXT NOT NULL,
    "effective_from" DATE NOT NULL,
    "effective_to" DATE,
    "bracket_order" INTEGER NOT NULL,
    "net_amount_from_ntd" DECIMAL(20,0) NOT NULL,
    "net_amount_to_ntd" DECIMAL(20,0),
    "tax_rate_percent" DECIMAL(6,3) NOT NULL,
    "exemption_ntd" DECIMAL(20,0) NOT NULL,
    "household_goods_exclusion_ntd" DECIMAL(20,0),
    "occupational_tools_exclusion_ntd" DECIMAL(20,0),
    "spouse_deduction_ntd" DECIMAL(20,0),
    "child_deduction_ntd" DECIMAL(20,0),
    "parent_deduction_ntd" DECIMAL(20,0),
    "disability_deduction_ntd" DECIMAL(20,0),
    "dependent_relative_deduction_ntd" DECIMAL(20,0),
    "funeral_deduction_ntd" DECIMAL(20,0),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "estate_gift_tax_bracket_pkey" PRIMARY KEY ("tax_type","effective_from","bracket_order")
);

CREATE VIEW "export"."v_estate_gift_tax_brackets" AS
SELECT
  "tax_type",
  "effective_from",
  "effective_to",
  "bracket_order",
  "net_amount_from_ntd",
  "net_amount_to_ntd",
  "tax_rate_percent" AS "tax_rate_pct",
  "exemption_ntd",
  "household_goods_exclusion_ntd",
  "occupational_tools_exclusion_ntd",
  "spouse_deduction_ntd",
  "child_deduction_ntd",
  "parent_deduction_ntd",
  "disability_deduction_ntd",
  "dependent_relative_deduction_ntd",
  "funeral_deduction_ntd",
  "updated_at"
FROM "public"."estate_gift_tax_bracket";

COMMENT ON VIEW "export"."v_estate_gift_tax_brackets" IS
  '遺產稅、贈與稅歷年的稅率級距、免稅額和扣除額（財政部賦稅署，data.gov.tw 133609），一個（tax_type, effective_from, bracket_order）一列，1995 年起。免稅額和扣除額同一段期間每一級都一樣。法規調整後平臺可能晚更新，正式計算前要對照財政部公告。由 annual-income-tax 匯入寫。';
COMMENT ON COLUMN "export"."v_estate_gift_tax_brackets"."tax_type" IS 'estate_tax 遺產稅、gift_tax 贈與稅';
COMMENT ON COLUMN "export"."v_estate_gift_tax_brackets"."effective_from" IS '開始適用的日期';
COMMENT ON COLUMN "export"."v_estate_gift_tax_brackets"."effective_to" IS '最後適用的日期；null 是現在還適用';
COMMENT ON COLUMN "export"."v_estate_gift_tax_brackets"."bracket_order" IS '級距，由低到高';
COMMENT ON COLUMN "export"."v_estate_gift_tax_brackets"."net_amount_from_ntd" IS '遺產或贈與淨額的級距下限，新台幣元';
COMMENT ON COLUMN "export"."v_estate_gift_tax_brackets"."net_amount_to_ntd" IS '級距上限，元；null 是沒有上限';
COMMENT ON COLUMN "export"."v_estate_gift_tax_brackets"."tax_rate_pct" IS '這一級的稅率，%（1 = 1%）';
COMMENT ON COLUMN "export"."v_estate_gift_tax_brackets"."exemption_ntd" IS '免稅額，元；贈與稅是每人每年';
COMMENT ON COLUMN "export"."v_estate_gift_tax_brackets"."household_goods_exclusion_ntd" IS '日常生活必需器具不計入遺產的金額，元；贈與稅是 null';
COMMENT ON COLUMN "export"."v_estate_gift_tax_brackets"."occupational_tools_exclusion_ntd" IS '職業工具不計入遺產的金額，元；贈與稅是 null';
COMMENT ON COLUMN "export"."v_estate_gift_tax_brackets"."spouse_deduction_ntd" IS '配偶扣除額，元；贈與稅是 null';
COMMENT ON COLUMN "export"."v_estate_gift_tax_brackets"."child_deduction_ntd" IS '每位直系血親卑親屬扣除額；未成年的還可以按年數加扣，元；贈與稅是 null';
COMMENT ON COLUMN "export"."v_estate_gift_tax_brackets"."parent_deduction_ntd" IS '每位父母扣除額，元；贈與稅是 null';
COMMENT ON COLUMN "export"."v_estate_gift_tax_brackets"."disability_deduction_ntd" IS '每位重度以上身心障礙者扣除額，元；贈與稅是 null';
COMMENT ON COLUMN "export"."v_estate_gift_tax_brackets"."dependent_relative_deduction_ntd" IS '每位受扶養兄弟姊妹、祖父母扣除額，元；贈與稅是 null';
COMMENT ON COLUMN "export"."v_estate_gift_tax_brackets"."funeral_deduction_ntd" IS '喪葬費扣除額，元；贈與稅是 null';

CREATE TABLE "public"."property_tax_rate" (
    "tax_type" TEXT NOT NULL,
    "effective_from" DATE NOT NULL,
    "effective_to" DATE,
    "item_order" INTEGER NOT NULL,
    "item_name" TEXT NOT NULL,
    "min_rate_percent" DECIMAL(6,3) NOT NULL,
    "max_rate_percent" DECIMAL(6,3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "property_tax_rate_pkey" PRIMARY KEY ("tax_type","effective_from","item_order")
);

CREATE VIEW "export"."v_property_tax_rates" AS
SELECT
  "tax_type",
  "effective_from",
  "effective_to",
  "item_order",
  "item_name",
  "min_rate_percent" AS "min_rate_pct",
  "max_rate_percent" AS "max_rate_pct",
  "updated_at"
FROM "public"."property_tax_rate";

COMMENT ON VIEW "export"."v_property_tax_rates" IS
  '房屋稅、地價稅、土地增值稅、契稅的歷年法定稅率（財政部賦稅署，data.gov.tw 135899、136321、136322、135901），一個（tax_type, effective_from, item_order）一列。土地增值稅長期持有的減徵沒有在內。正式計算前要對照法規。由 annual-income-tax 匯入寫。';
COMMENT ON COLUMN "export"."v_property_tax_rates"."tax_type" IS 'house_tax 房屋稅、land_value_tax 地價稅、land_value_increment_tax 土地增值稅、deed_tax 契稅';
COMMENT ON COLUMN "export"."v_property_tax_rates"."effective_from" IS '開始適用的日期';
COMMENT ON COLUMN "export"."v_property_tax_rates"."effective_to" IS '最後適用的日期；null 是現在還適用';
COMMENT ON COLUMN "export"."v_property_tax_rates"."item_order" IS '來源的項次順序';
COMMENT ON COLUMN "export"."v_property_tax_rates"."item_name" IS '課徵標的，來源原文；累進的算法寫在這裡';
COMMENT ON COLUMN "export"."v_property_tax_rates"."min_rate_pct" IS '稅率下限，%（1 = 1%）；房屋稅由各縣市在上下限之間自己定';
COMMENT ON COLUMN "export"."v_property_tax_rates"."max_rate_pct" IS '稅率上限，%；只有單一稅率時跟下限相同';

CREATE TABLE "public"."semiannual_urban_land_price_index" (
    "year" INTEGER NOT NULL,
    "half" INTEGER NOT NULL,
    "region_name" TEXT NOT NULL,
    "county_code" TEXT,
    "index_value" DECIMAL(8,2) NOT NULL,
    "residential_index_value" DECIMAL(8,2),
    "commercial_index_value" DECIMAL(8,2),
    "industrial_index_value" DECIMAL(8,2),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "semiannual_urban_land_price_index_pkey" PRIMARY KEY ("year","half","region_name")
);

CREATE VIEW "export"."v_semiannual_urban_land_price_indices" AS
SELECT
  "year",
  "half",
  "region_name",
  "county_code",
  "index_value",
  "residential_index_value",
  "commercial_index_value",
  "industrial_index_value",
  "updated_at"
FROM "public"."semiannual_urban_land_price_index";

COMMENT ON VIEW "export"."v_semiannual_urban_land_price_indices" IS
  '全國和各縣市的都市地價指數，半年一次（內政部，data.gov.tw 14527），一個（year, half, region_name）一列，2018 下半年起，更早的來源沒有。是土地的價格，不是房價。由 land-price 匯入寫。';
COMMENT ON COLUMN "export"."v_semiannual_urban_land_price_indices"."year" IS '西元年';
COMMENT ON COLUMN "export"."v_semiannual_urban_land_price_indices"."half" IS '1 上半年、2 下半年';
COMMENT ON COLUMN "export"."v_semiannual_urban_land_price_indices"."region_name" IS '「全國」或縣市；指數不能加總，所以全國也收';
COMMENT ON COLUMN "export"."v_semiannual_urban_land_price_indices"."county_code" IS '縣市的英文字母代碼，跟 v_monthly_new_mortgages_by_county 相同；全國是 null';
COMMENT ON COLUMN "export"."v_semiannual_urban_land_price_indices"."index_value" IS '總指數，2023 上半年 = 100；各縣市各自定基，不能比高低';
COMMENT ON COLUMN "export"."v_semiannual_urban_land_price_indices"."residential_index_value" IS '住宅區指數；2023 下半年起，更早是 null';
COMMENT ON COLUMN "export"."v_semiannual_urban_land_price_indices"."commercial_index_value" IS '商業區指數；2023 下半年起，更早或沒有商業區是 null';
COMMENT ON COLUMN "export"."v_semiannual_urban_land_price_indices"."industrial_index_value" IS '工業區指數；2023 下半年起，更早或沒有工業區是 null';

CREATE TABLE "public"."annual_land_value_adjustment" (
    "year" INTEGER NOT NULL,
    "value_type" TEXT NOT NULL,
    "region_name" TEXT NOT NULL,
    "county_code" TEXT,
    "change_percent" DECIMAL(8,3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "annual_land_value_adjustment_pkey" PRIMARY KEY ("year","value_type","region_name")
);

CREATE VIEW "export"."v_annual_land_value_adjustments" AS
SELECT
  "year",
  "value_type",
  "region_name",
  "county_code",
  "change_percent" AS "change_pct",
  "updated_at"
FROM "public"."annual_land_value_adjustment";

COMMENT ON VIEW "export"."v_annual_land_value_adjustments" IS
  '公告地價和公告土地現值每次調整的幅度，全國和各縣市（內政部，data.gov.tw 24812、24814），一個（year, value_type, region_name）一列。是政府課稅用的地價，跟著市價調，但比市價低。由 land-price 匯入寫。';
COMMENT ON COLUMN "export"."v_annual_land_value_adjustments"."year" IS '西元年，1 月 1 日公告的';
COMMENT ON COLUMN "export"."v_annual_land_value_adjustments"."value_type" IS 'announced_land_value 公告地價（課地價稅用，現在兩年一次）、announced_current_land_value 公告土地現值（課土地增值稅用，每年）';
COMMENT ON COLUMN "export"."v_annual_land_value_adjustments"."region_name" IS '「全國」或縣市';
COMMENT ON COLUMN "export"."v_annual_land_value_adjustments"."county_code" IS '縣市的英文字母代碼，跟 v_monthly_new_mortgages_by_county 相同；全國是 null';
COMMENT ON COLUMN "export"."v_annual_land_value_adjustments"."change_pct" IS '跟上一次公告比的調幅，%';
-- 前一個 migration 上線後核對發現的兩件事，補進說明
COMMENT ON COLUMN "export"."v_monthly_fund_expenses"."fund_tax_id" IS '基金統編 8 碼，一檔基金一個，不分級別；v_fund_profiles、v_fund_daily_navs 的 fund_tax_id 後面可能多級別字尾，要用 left(fund_tax_id, 8) 接';
COMMENT ON VIEW "export"."v_monthly_mortgage_balances_by_county" IS
  '各縣市的房貸餘額、人數和平均利率，按擔保品（房子）所在地分（聯徵中心，data.gov.tw 21944），一個（月份, county_code）一列，2012-01 起。當月新借的看 v_monthly_new_mortgages_by_county。各縣市加起來比 v_monthly_loan_balances_by_age 的 mortgage 少約一成，來源沒有說明原因，看全國總額用後者。不含逾期、催收、呆帳。聯徵中心每季才換檔，最多落後約半年。由 monthly-loan-balance 匯入寫。';

COMMIT;
