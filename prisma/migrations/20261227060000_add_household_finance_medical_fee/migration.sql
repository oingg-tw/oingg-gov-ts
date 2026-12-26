-- 家庭收支兩支、醫療費用兩支（使用者 2026-12-26 問單親雙親收支差異和手術費用）。新表、新 view，不動既有的。
BEGIN;
SET LOCAL lock_timeout = '3s';

CREATE TABLE "public"."annual_household_finance" (
    "year" INTEGER NOT NULL,
    "group_type" TEXT NOT NULL,
    "group_key" TEXT NOT NULL,
    "disposable_income_ntd" INTEGER NOT NULL,
    "consumption_ntd" INTEGER NOT NULL,
    "non_consumption_ntd" INTEGER NOT NULL,
    "savings_ntd" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "annual_household_finance_pkey" PRIMARY KEY ("year","group_type","group_key")
);

CREATE VIEW "export"."v_annual_household_finances" AS
SELECT
  "year",
  "group_type",
  "group_key",
  "disposable_income_ntd",
  "consumption_ntd",
  "non_consumption_ntd",
  "savings_ntd",
  "updated_at"
FROM "public"."annual_household_finance";

COMMENT ON VIEW "export"."v_annual_household_finances" IS
  '臺灣平均每戶的可支配所得、消費支出和儲蓄，按家庭型態或所得五等分分（主計總處家庭收支調查，data.gov.tw 45126、76265、79207、54823、91925、98834、98835、93950），一個（year, group_type, group_key）一列，1998 年起。是抽樣調查，而且是每戶不是每人：各型態戶內人數不同，單親也包含子女已成年的，直接比金額會高估差距。沒有除以人數的資料。由 annual-household-finance 匯入寫。';
COMMENT ON COLUMN "export"."v_annual_household_finances"."year" IS '西元年';
COMMENT ON COLUMN "export"."v_annual_household_finances"."group_type" IS 'family_type 家庭型態、income_quintile 可支配所得五等分。兩種是同一批家庭的不同分法';
COMMENT ON COLUMN "export"."v_annual_household_finances"."group_key" IS 'family_type：all 全體、single_person 單人、couple 夫婦（沒有同住子女）、single_parent 單親、nuclear 核心（父母加未婚子女，也就是雙親）、grandparent 祖孫、three_generation 三代、other 其他；income_quintile：quintile_1 最低所得的 20%～quintile_5 最高的 20%';
COMMENT ON COLUMN "export"."v_annual_household_finances"."disposable_income_ntd" IS '平均每戶可支配所得，新台幣元；已經扣掉稅、社會保險費、利息等非消費支出';
COMMENT ON COLUMN "export"."v_annual_household_finances"."consumption_ntd" IS '平均每戶消費支出，元';
COMMENT ON COLUMN "export"."v_annual_household_finances"."non_consumption_ntd" IS '平均每戶非消費支出：稅、社會保險費、利息、對外捐贈等，元；不在可支配所得裡';
COMMENT ON COLUMN "export"."v_annual_household_finances"."savings_ntd" IS '平均每戶儲蓄，元；等於可支配所得減消費支出';

CREATE TABLE "public"."annual_household_spending_share" (
    "year" INTEGER NOT NULL,
    "spending_category" TEXT NOT NULL,
    "share_percent" DECIMAL(6,2) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "annual_household_spending_share_pkey" PRIMARY KEY ("year","spending_category")
);

CREATE VIEW "export"."v_annual_household_spending_shares" AS
SELECT
  "year",
  "spending_category",
  "share_percent" AS "share_pct",
  "updated_at"
FROM "public"."annual_household_spending_share";

COMMENT ON VIEW "export"."v_annual_household_spending_shares" IS
  '臺灣家庭消費支出花在哪裡，各類占比（主計總處家庭收支調查，data.gov.tw 6588），一個（year, spending_category）一列，1976 年起。只有全體家庭，沒有按家庭型態分。由 annual-household-finance 匯入寫。';
COMMENT ON COLUMN "export"."v_annual_household_spending_shares"."year" IS '西元年';
COMMENT ON COLUMN "export"."v_annual_household_spending_shares"."spending_category" IS 'food_beverage_tobacco 食品飲料菸草、clothing_footwear 衣著、housing_utilities 住宅水電瓦斯（含自有住宅設算租金）、furnishings_household 家具家務、health 醫療保健（含健保給付和自付）、transport_communication 交通通訊、recreation_education 休閒教育、restaurants_hotels 餐廳住宿、insurance_finance 保險金融服務、other 其他';
COMMENT ON COLUMN "export"."v_annual_household_spending_shares"."share_pct" IS '占消費支出，%；十類加起來是 100';

CREATE TABLE "public"."hospital_self_pay_device_price" (
    "hospital_code" TEXT NOT NULL,
    "item_code" TEXT NOT NULL,
    "hospital_name" TEXT NOT NULL,
    "hospital_level" TEXT NOT NULL,
    "county_code" TEXT NOT NULL,
    "county_name" TEXT NOT NULL,
    "device_category" TEXT NOT NULL,
    "device_function" TEXT NOT NULL,
    "item_name" TEXT NOT NULL,
    "permit_number" TEXT NOT NULL,
    "nhi_points" INTEGER NOT NULL,
    "hospital_charge_ntd" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hospital_self_pay_device_price_pkey" PRIMARY KEY ("hospital_code","item_code")
);

CREATE VIEW "export"."v_hospital_self_pay_device_prices" AS
SELECT
  "hospital_code",
  "item_code",
  "hospital_name",
  "hospital_level",
  "county_code",
  "county_name",
  "device_category",
  "device_function",
  "item_name",
  "permit_number",
  "nhi_points",
  "hospital_charge_ntd",
  "updated_at"
FROM "public"."hospital_self_pay_device_price";

COMMENT ON VIEW "export"."v_hospital_self_pay_device_prices" IS
  '各醫院、診所的自付差額醫材收多少錢（健保署，data.gov.tw 127336），一個（hospital_code, item_code）一列。只有健保部分給付、病人補差額的醫材（人工水晶體、塗藥支架、人工關節、骨釘等），不是整台手術的費用；完全自費的手術、病房差額、醫師費不在內。現況表，沒有歷史。由 medical-fee 匯入寫。';
COMMENT ON COLUMN "export"."v_hospital_self_pay_device_prices"."hospital_code" IS '醫事機構代碼';
COMMENT ON COLUMN "export"."v_hospital_self_pay_device_prices"."item_code" IS '特殊材料代碼';
COMMENT ON COLUMN "export"."v_hospital_self_pay_device_prices"."hospital_level" IS 'medical_center 醫學中心、regional_hospital 區域醫院、district_hospital 地區醫院、clinic 診所';
COMMENT ON COLUMN "export"."v_hospital_self_pay_device_prices"."county_code" IS '縣市的英文字母代碼，跟 v_monthly_new_mortgages_by_county 相同';
COMMENT ON COLUMN "export"."v_hospital_self_pay_device_prices"."device_category" IS '品項類別，例如「特殊功能人工水晶體」「冠狀動脈塗藥支架」';
COMMENT ON COLUMN "export"."v_hospital_self_pay_device_prices"."device_function" IS '功能分類；比價要在同一個功能分類裡比';
COMMENT ON COLUMN "export"."v_hospital_self_pay_device_prices"."item_name" IS '產品名稱';
COMMENT ON COLUMN "export"."v_hospital_self_pay_device_prices"."permit_number" IS '醫療器材許可證字號';
COMMENT ON COLUMN "export"."v_hospital_self_pay_device_prices"."nhi_points" IS '健保給付點數，約等於元';
COMMENT ON COLUMN "export"."v_hospital_self_pay_device_prices"."hospital_charge_ntd" IS '院所收費，新台幣元。來源沒有寫定義；從數字看是病人自己付的差額，健保給付另計（例如 42,256 = 45,000 - 2,744）';

CREATE TABLE "public"."nhi_medical_service_fee" (
    "service_code" TEXT NOT NULL,
    "effective_from" DATE NOT NULL,
    "effective_to" DATE,
    "service_name" TEXT NOT NULL,
    "service_name_en" TEXT,
    "points" INTEGER NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "nhi_medical_service_fee_pkey" PRIMARY KEY ("service_code","effective_from")
);

CREATE VIEW "export"."v_nhi_medical_service_fees" AS
SELECT
  "service_code",
  "effective_from",
  "effective_to",
  "service_name",
  "service_name_en",
  "points",
  "notes",
  "updated_at"
FROM "public"."nhi_medical_service_fee";

COMMENT ON VIEW "export"."v_nhi_medical_service_fees" IS
  '健保給付的每一種診察、檢查、手術、處置付給醫院多少點（健保署，data.gov.tw 174450），一個（service_code, effective_from）一列，約 6,300 項。住院手術多半改用診斷關聯群（DRG）包裹給付，實際給付不等於這裡的點數；病人付的是部分負擔和自費項目，不是這個金額。由 medical-fee 匯入寫。';
COMMENT ON COLUMN "export"."v_nhi_medical_service_fees"."service_code" IS '診療項目代碼；手術大多是 62～88 開頭';
COMMENT ON COLUMN "export"."v_nhi_medical_service_fees"."effective_from" IS '生效起日；已經公告、還沒生效的下一版也在裡面';
COMMENT ON COLUMN "export"."v_nhi_medical_service_fees"."effective_to" IS '生效迄日；null 是沒有訂結束日';
COMMENT ON COLUMN "export"."v_nhi_medical_service_fees"."service_name" IS '項目名稱';
COMMENT ON COLUMN "export"."v_nhi_medical_service_fees"."service_name_en" IS '英文名稱；null 是來源空白';
COMMENT ON COLUMN "export"."v_nhi_medical_service_fees"."points" IS '健保支付點數，約等於元；是健保付給醫院的，不是病人付的';
COMMENT ON COLUMN "export"."v_nhi_medical_service_fees"."notes" IS '適應症、申報規定、可以加計的比例；null 是沒有';

COMMIT;
