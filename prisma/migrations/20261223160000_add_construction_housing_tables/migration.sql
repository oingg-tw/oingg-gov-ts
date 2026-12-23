-- 營建、房市四支（2026-12-23，使用者經回測與投顧用要的，訓練營造股指標）：
--   monthly_building_permit → v_monthly_building_permits：建造執照、使用執照（內政部，13481、13488）
--   monthly_building_sale_registration → v_monthly_building_sale_registrations：建物買賣移轉登記（內政部，13898）
--   monthly_five_major_bank_new_loan → v_monthly_five_major_bank_new_loans：五大銀行新承做放款（央行，6551）
--   monthly_construction_cost_index → v_monthly_construction_cost_indices：營造工程物價指數（主計總處，8246）
-- 全部是新表、新 view，不動既有的。來源都沒有歷次公布日，view 的 estimated_announcement_date 照官方預告的最晚日子往後估。
BEGIN;
SET LOCAL lock_timeout = '3s';

CREATE TABLE "public"."monthly_building_permit" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "permit_type" TEXT NOT NULL,
    "county_name" TEXT NOT NULL,
    "building_use" TEXT NOT NULL,
    "permit_count" INTEGER NOT NULL,
    "floor_area_sqm" INTEGER NOT NULL,
    "construction_cost_thousand_ntd" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_building_permit_pkey" PRIMARY KEY ("year","month","permit_type","county_name","building_use")
);

CREATE TABLE "public"."monthly_building_sale_registration" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "county_name" TEXT NOT NULL,
    "building_count" INTEGER NOT NULL,
    "floor_area_sqm" DECIMAL(14,2) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_building_sale_registration_pkey" PRIMARY KEY ("year","month","county_name")
);

CREATE TABLE "public"."monthly_five_major_bank_new_loan" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "loan_type" TEXT NOT NULL,
    "loan_amount_million_ntd" INTEGER NOT NULL,
    "average_rate_percent" DECIMAL(8,4) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_five_major_bank_new_loan_pkey" PRIMARY KEY ("year","month","loan_type")
);

CREATE TABLE "public"."monthly_construction_cost_index" (
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "item_code" TEXT NOT NULL,
    "item_name" TEXT NOT NULL,
    "index_value" DECIMAL(10,4),
    "yoy_change_percent" DECIMAL(8,4),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "monthly_construction_cost_index_pkey" PRIMARY KEY ("year","month","item_code")
);

CREATE VIEW "export"."v_monthly_building_permits" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "permit_type",
  "county_name",
  "building_use",
  "permit_count",
  "floor_area_sqm",
  "construction_cost_thousand_ntd",
  (make_date("year", "month", 1) + INTERVAL '2 months 9 days')::date AS "estimated_announcement_date",
  "updated_at"
FROM "public"."monthly_building_permit";

COMMENT ON VIEW "export"."v_monthly_building_permits" IS
  '各縣市每月核發的建造執照、使用執照（內政部，data.gov.tw 13481、13488），一個（月份, permit_type, county_name, building_use）一列，2006-01 起。沒有全國和用途合計列，加總就是（匯入時核對過等於官方合計）。改制前的縣市已併進現在的 22 縣市。由 monthly-building-permit 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_building_permits"."permit_type" IS 'construction 建造執照（動工前）、occupancy 使用執照（完工後）';
COMMENT ON COLUMN "export"."v_monthly_building_permits"."county_name" IS '22 縣市，另有「國家公園管理處」「其他內政部指定特設主管建築機關」（科學園區等）；全國要連這兩個一起加';
COMMENT ON COLUMN "export"."v_monthly_building_permits"."building_use" IS 'residential 住宅、dormitory 宿舍安養、commercial 商業、industrial_warehouse 工業倉儲、office_service 辦公服務、leisure_education 休閒文教、religious_funeral 宗教殯葬、health_welfare 衛生福利更生、public_assembly 公共集會、hazardous_goods 危險物品、other 其他（含農業設施）';
COMMENT ON COLUMN "export"."v_monthly_building_permits"."permit_count" IS '件數；0 是當月沒有核發';
COMMENT ON COLUMN "export"."v_monthly_building_permits"."floor_area_sqm" IS '總樓地板面積，平方公尺';
COMMENT ON COLUMN "export"."v_monthly_building_permits"."construction_cost_thousand_ntd" IS '工程造價，新台幣千元，申報的造價，不是市價；null 是有核發但來源沒給造價（2006 年的 other，之後零星幾格）';
COMMENT ON COLUMN "export"."v_monthly_building_permits"."estimated_announcement_date" IS '推估公告日，不是真的公告日：資料月份後第二個月的 10 日。官方預告是次月底，2026-10～2027-09 最晚排到再下個月 3 日；更早年度的實際公告日沒有紀錄';

CREATE VIEW "export"."v_monthly_building_sale_registrations" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "county_name",
  "building_count",
  "floor_area_sqm",
  (make_date("year", "month", 1) + INTERVAL '2 months 4 days')::date AS "estimated_announcement_date",
  "updated_at"
FROM "public"."monthly_building_sale_registration";

COMMENT ON VIEW "export"."v_monthly_building_sale_registrations" IS
  '各縣市每月的建物買賣移轉登記（內政部，data.gov.tw 13898），一個（月份, county_name）一列，1999-01 起。只算買賣，不含第一次登記、拍賣、繼承、贈與；含住宅以外的建物。沒有全國列，22 縣市加總就是。登記通常比簽約晚一個月左右。由 monthly-building-sale-registration 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_building_sale_registrations"."building_count" IS '棟數，以建號計（公寓一戶算一棟）';
COMMENT ON COLUMN "export"."v_monthly_building_sale_registrations"."floor_area_sqm" IS '登記面積，平方公尺';
COMMENT ON COLUMN "export"."v_monthly_building_sale_registrations"."estimated_announcement_date" IS '推估公告日，不是真的公告日：資料月份後第二個月的 5 日。官方預告是次月 23～27 日；更早年度的實際公告日沒有紀錄';

CREATE VIEW "export"."v_monthly_five_major_bank_new_loans" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "loan_type",
  "loan_amount_million_ntd",
  "average_rate_percent" AS "average_rate_pct",
  (make_date("year", "month", 1) + INTERVAL '2 months 4 days')::date AS "estimated_announcement_date",
  "updated_at"
FROM "public"."monthly_five_major_bank_new_loan";

COMMENT ON VIEW "export"."v_monthly_five_major_bank_new_loans" IS
  '五大銀行（臺銀、合庫、土銀、華南、一銀）每月新承做放款的金額和加權平均利率（中央銀行，data.gov.tw 6551），一個（月份, loan_type）一列，1997-01 起。由 monthly-five-major-bank-new-loan 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_five_major_bank_new_loans"."loan_type" IS 'mortgage 購屋貸款、capital_expenditure 資本支出貸款、working_capital 週轉金貸款、consumer 消費性貸款、total 合計（不要跟前四種相加）';
COMMENT ON COLUMN "export"."v_monthly_five_major_bank_new_loans"."loan_amount_million_ntd" IS '當月新承做金額，新台幣百萬元';
COMMENT ON COLUMN "export"."v_monthly_five_major_bank_new_loans"."average_rate_pct" IS '當月新承做的加權平均利率，年息百分比（1 = 1%）';
COMMENT ON COLUMN "export"."v_monthly_five_major_bank_new_loans"."estimated_announcement_date" IS '推估公告日，不是真的公告日：資料月份後第二個月的 5 日。央行新聞稿約次月 18～25 日，開放資料檔次月底換；更早年度的實際公告日沒有紀錄';

CREATE VIEW "export"."v_monthly_construction_cost_indices" AS
SELECT
  make_date("year", "month", 1) AS "year_month",
  "item_code",
  "item_name",
  "index_value",
  "yoy_change_percent" AS "yoy_change_pct",
  (make_date("year", "month", 1) + INTERVAL '1 month 14 days')::date AS "estimated_announcement_date",
  "updated_at"
FROM "public"."monthly_construction_cost_index";

COMMENT ON VIEW "export"."v_monthly_construction_cost_indices" IS
  '營造工程物價指數（行政院主計總處，data.gov.tw 8246），29 項各一個月一列，1991-01 起。只有最新值，是修正後的：公布後 3 個月內可能修正，換基期會重算整段歷史。不是第一次公布的值，回測要自己再往後延。由 monthly-construction-cost-index 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_construction_cost_indices"."item_code" IS 'gov 定的代碼，主計總處改名時不變：total 總指數、materials 材料類（materials_cement 水泥、materials_metal 金屬……）、services 勞務類、building 建築工程、civil 土木工程，底下再加後綴';
COMMENT ON COLUMN "export"."v_monthly_construction_cost_indices"."index_value" IS '指數，現在的基期是民國 110 年 = 100；null 是那一項還沒開始編（工程別的指數從 1998～2013 年才有）';
COMMENT ON COLUMN "export"."v_monthly_construction_cost_indices"."yoy_change_pct" IS '跟去年同月比，%（1 = 1%）';
COMMENT ON COLUMN "export"."v_monthly_construction_cost_indices"."estimated_announcement_date" IS '推估公告日，不是真的公告日：次月 15 日。官方預告是次月第 5 個工作日，遇春節延後，2026-10～2027-09 最晚 12 日；是第一次公布的日子，之後的修正不算';

COMMIT;
