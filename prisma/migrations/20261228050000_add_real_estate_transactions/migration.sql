-- 實價登錄（內政部，data.gov.tw 18703）：買賣、預售、租賃各一張表，加一張記抓過哪些檔的。使用者 2026-12-27 核准，給地圖選房用。只加新表、新 view。
BEGIN;
SET LOCAL lock_timeout = '3s';

CREATE TABLE "public"."real_estate_sale" (
    "transaction_no" TEXT NOT NULL,
    "release_code" TEXT NOT NULL,
    "county_code" TEXT NOT NULL,
    "county_name" TEXT NOT NULL,
    "township_name" TEXT,
    "transaction_target" TEXT,
    "address" TEXT,
    "transaction_date" DATE,
    "land_count" INTEGER NOT NULL,
    "building_count" INTEGER NOT NULL,
    "parking_count" INTEGER NOT NULL,
    "building_type" TEXT,
    "floor_label" TEXT,
    "total_floors" INTEGER,
    "main_use" TEXT,
    "main_material" TEXT,
    "completion_date" DATE,
    "land_area_sqm" DECIMAL(14,2) NOT NULL,
    "building_area_sqm" DECIMAL(14,2) NOT NULL,
    "bedroom_count" INTEGER,
    "living_room_count" INTEGER,
    "bathroom_count" INTEGER,
    "has_partition" BOOLEAN,
    "has_management_organization" BOOLEAN,
    "main_building_area_sqm" DECIMAL(14,2) NOT NULL,
    "auxiliary_building_area_sqm" DECIMAL(14,2) NOT NULL,
    "balcony_area_sqm" DECIMAL(14,2) NOT NULL,
    "has_elevator" BOOLEAN,
    "urban_zoning" TEXT,
    "non_urban_zoning" TEXT,
    "non_urban_land_use" TEXT,
    "total_price_ntd" BIGINT NOT NULL,
    "price_per_sqm" INTEGER,
    "parking_type" TEXT,
    "parking_area_sqm" DECIMAL(14,2),
    "parking_price_ntd" BIGINT,
    "transfer_no" TEXT,
    "note" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "real_estate_sale_pkey" PRIMARY KEY ("transaction_no")
);
CREATE INDEX "real_estate_sale_county_code_township_name_transaction_date_idx" ON "public"."real_estate_sale"("county_code", "township_name", "transaction_date");

CREATE VIEW "export"."v_real_estate_sales" AS
SELECT
  "transaction_no",
  "release_code",
  "county_code",
  "county_name",
  "township_name",
  "transaction_target",
  "address",
  "transaction_date",
  "land_count",
  "building_count",
  "parking_count",
  "building_type",
  "floor_label",
  "total_floors",
  "main_use",
  "main_material",
  "completion_date",
  "land_area_sqm",
  "building_area_sqm",
  "bedroom_count",
  "living_room_count",
  "bathroom_count",
  "has_partition",
  "has_management_organization",
  "main_building_area_sqm",
  "auxiliary_building_area_sqm",
  "balcony_area_sqm",
  "has_elevator",
  "urban_zoning",
  "non_urban_zoning",
  "non_urban_land_use",
  "total_price_ntd",
  "price_per_sqm",
  "parking_type",
  "parking_area_sqm",
  "parking_price_ntd",
  "transfer_no",
  "note",
  "updated_at"
FROM "public"."real_estate_sale";

COMMENT ON VIEW "export"."v_real_estate_sales" IS
  '買賣成交案件，一筆一列。內政部「不動產成交案件實際資訊」（實價登錄），2012 年 8 月起。每月 1、11、21 日公布一批旬檔，每季另有一個季檔。同一個編號後來又公布的是更正，留最新的；來源撤下的不會跟著刪';
COMMENT ON COLUMN "export"."v_real_estate_sales"."transaction_no" IS '來源的編號，一筆案件一個。後來公布的更正會蓋掉前面的，所以同一個編號的數字可能會變';
COMMENT ON COLUMN "export"."v_real_estate_sales"."release_code" IS '哪一批公布的：114S2 是民國 114 年第 2 季的季檔，20261211 是 2026-12-11 公布的旬檔。旬檔的案件後來也會收進季檔，值沒變的留旬檔的日期；2026-10 以前的只有季檔，沒有每筆的公布日';
COMMENT ON COLUMN "export"."v_real_estate_sales"."county_code" IS '縣市的英文字母代碼';
COMMENT ON COLUMN "export"."v_real_estate_sales"."county_name" IS '縣市';
COMMENT ON COLUMN "export"."v_real_estate_sales"."township_name" IS '鄉鎮市區；新竹市、嘉義市來源只寫整個市；來源沒寫的是 null';
COMMENT ON COLUMN "export"."v_real_estate_sales"."transaction_target" IS 'land 土地；building 建物；land_building 房地；land_building_parking 房地加車位；parking 車位';
COMMENT ON COLUMN "export"."v_real_estate_sales"."address" IS '來源的土地位置或建物門牌，原文。較早的只寫到區段（例如 1～30 號）；來源打不出來的罕用字會是四碼英數（815b榔段）';
COMMENT ON COLUMN "export"."v_real_estate_sales"."transaction_date" IS '交易日（簽約）。照申報內容，有少數填錯的（未來的日期、幾十年前的日期）；日期不存在的是 null';
COMMENT ON COLUMN "export"."v_real_estate_sales"."land_count" IS '土地筆數';
COMMENT ON COLUMN "export"."v_real_estate_sales"."building_count" IS '建物棟數';
COMMENT ON COLUMN "export"."v_real_estate_sales"."parking_count" IS '車位數';
COMMENT ON COLUMN "export"."v_real_estate_sales"."building_type" IS 'townhouse 透天厝；apartment 公寓（5 樓以下無電梯）；mid_rise 華廈（10 層以下有電梯）；high_rise 住宅大樓（11 層以上有電梯）；studio 套房；storefront 店面；office_building 辦公商業大樓；factory_office 廠辦；factory 工廠；warehouse 倉庫；farmhouse 農舍；other 其他。只賣土地的來源多半也寫其他';
COMMENT ON COLUMN "export"."v_real_estate_sales"."floor_label" IS '移轉或租賃的樓層，原文（六層，陽台；全）';
COMMENT ON COLUMN "export"."v_real_estate_sales"."total_floors" IS '總樓層數；來源沒寫或不是數字的是 null';
COMMENT ON COLUMN "export"."v_real_estate_sales"."main_use" IS '主要用途，原文';
COMMENT ON COLUMN "export"."v_real_estate_sales"."main_material" IS '主要建材，原文';
COMMENT ON COLUMN "export"."v_real_estate_sales"."completion_date" IS '建築完成日；來源沒寫或只寫到年月的是 null';
COMMENT ON COLUMN "export"."v_real_estate_sales"."land_area_sqm" IS '移轉的土地面積，平方公尺';
COMMENT ON COLUMN "export"."v_real_estate_sales"."building_area_sqm" IS '移轉的建物總面積，平方公尺，含公設；車位登記在建物裡的也算在內';
COMMENT ON COLUMN "export"."v_real_estate_sales"."bedroom_count" IS '房；填成五位數以上的是 null';
COMMENT ON COLUMN "export"."v_real_estate_sales"."living_room_count" IS '廳；同上';
COMMENT ON COLUMN "export"."v_real_estate_sales"."bathroom_count" IS '衛；同上';
COMMENT ON COLUMN "export"."v_real_estate_sales"."has_partition" IS '有沒有隔間';
COMMENT ON COLUMN "export"."v_real_estate_sales"."has_management_organization" IS '有沒有管理組織';
COMMENT ON COLUMN "export"."v_real_estate_sales"."main_building_area_sqm" IS '主建物面積，平方公尺';
COMMENT ON COLUMN "export"."v_real_estate_sales"."auxiliary_building_area_sqm" IS '附屬建物面積，平方公尺';
COMMENT ON COLUMN "export"."v_real_estate_sales"."balcony_area_sqm" IS '陽台面積，平方公尺';
COMMENT ON COLUMN "export"."v_real_estate_sales"."has_elevator" IS '有沒有電梯；約 2020 年中以前來源沒有';
COMMENT ON COLUMN "export"."v_real_estate_sales"."urban_zoning" IS '都市土地使用分區，原文（住、商、工……，有的寫得比較細）';
COMMENT ON COLUMN "export"."v_real_estate_sales"."non_urban_zoning" IS '非都市土地使用分區，原文';
COMMENT ON COLUMN "export"."v_real_estate_sales"."non_urban_land_use" IS '非都市土地使用編定，原文';
COMMENT ON COLUMN "export"."v_real_estate_sales"."total_price_ntd" IS '總價，元，含車位';
COMMENT ON COLUMN "export"."v_real_estate_sales"."price_per_sqm" IS '單價，元/平方公尺；來源算好的：車位價有另外寫的，已經扣掉車位的價格和面積；沒有另外寫的是總價除以含車位的總面積，會偏低，算行情時建議排除 parking_count > 0 而 parking_price_ntd 是 null 的';
COMMENT ON COLUMN "export"."v_real_estate_sales"."parking_type" IS 'ramp_flat 坡道平面；ramp_mechanical 坡道機械；lift_flat 升降平面；lift_mechanical 升降機械；first_floor_flat 一樓平面；tower 塔式；other 其他；null 是沒有車位';
COMMENT ON COLUMN "export"."v_real_estate_sales"."parking_area_sqm" IS '車位面積，平方公尺；沒有車位或來源沒另外寫的是 null';
COMMENT ON COLUMN "export"."v_real_estate_sales"."parking_price_ntd" IS '車位總價，元；沒有車位或來源沒另外寫的是 null';
COMMENT ON COLUMN "export"."v_real_estate_sales"."transfer_no" IS '來源的移轉編號，較早的沒有';
COMMENT ON COLUMN "export"."v_real_estate_sales"."note" IS '備註，原文：親友交易、增建、毛胚屋這些特殊情形寫在這裡，算行情前要先看';

CREATE TABLE "public"."real_estate_presale" (
    "transaction_no" TEXT NOT NULL,
    "release_code" TEXT NOT NULL,
    "county_code" TEXT NOT NULL,
    "county_name" TEXT NOT NULL,
    "township_name" TEXT,
    "transaction_target" TEXT,
    "address" TEXT,
    "transaction_date" DATE,
    "project_name" TEXT,
    "unit_label" TEXT,
    "land_count" INTEGER NOT NULL,
    "building_count" INTEGER NOT NULL,
    "parking_count" INTEGER NOT NULL,
    "building_type" TEXT,
    "floor_label" TEXT,
    "total_floors" INTEGER,
    "main_use" TEXT,
    "main_material" TEXT,
    "land_area_sqm" DECIMAL(14,2) NOT NULL,
    "building_area_sqm" DECIMAL(14,2) NOT NULL,
    "bedroom_count" INTEGER,
    "living_room_count" INTEGER,
    "bathroom_count" INTEGER,
    "has_partition" BOOLEAN,
    "has_management_organization" BOOLEAN,
    "urban_zoning" TEXT,
    "non_urban_zoning" TEXT,
    "non_urban_land_use" TEXT,
    "total_price_ntd" BIGINT NOT NULL,
    "price_per_sqm" INTEGER,
    "parking_type" TEXT,
    "parking_area_sqm" DECIMAL(14,2),
    "parking_price_ntd" BIGINT,
    "cancelled_date" DATE,
    "cancellation_scope" TEXT,
    "note" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "real_estate_presale_pkey" PRIMARY KEY ("transaction_no")
);
CREATE INDEX "real_estate_presale_county_code_township_name_transaction_d_idx" ON "public"."real_estate_presale"("county_code", "township_name", "transaction_date");

CREATE VIEW "export"."v_real_estate_presales" AS
SELECT
  "transaction_no",
  "release_code",
  "county_code",
  "county_name",
  "township_name",
  "transaction_target",
  "address",
  "transaction_date",
  "project_name",
  "unit_label",
  "land_count",
  "building_count",
  "parking_count",
  "building_type",
  "floor_label",
  "total_floors",
  "main_use",
  "main_material",
  "land_area_sqm",
  "building_area_sqm",
  "bedroom_count",
  "living_room_count",
  "bathroom_count",
  "has_partition",
  "has_management_organization",
  "urban_zoning",
  "non_urban_zoning",
  "non_urban_land_use",
  "total_price_ntd",
  "price_per_sqm",
  "parking_type",
  "parking_area_sqm",
  "parking_price_ntd",
  "cancelled_date",
  "cancellation_scope",
  "note",
  "updated_at"
FROM "public"."real_estate_presale";

COMMENT ON VIEW "export"."v_real_estate_presales" IS
  '預售屋成交案件，一筆一列。內政部「不動產成交案件實際資訊」（實價登錄），2012 年 8 月起。每月 1、11、21 日公布一批旬檔，每季另有一個季檔。同一個編號後來又公布的是更正，留最新的；來源撤下的不會跟著刪。解約的也留著，算行情時要排除 cancelled_date 不是 null 的';
COMMENT ON COLUMN "export"."v_real_estate_presales"."transaction_no" IS '來源的編號，一筆案件一個。後來公布的更正會蓋掉前面的，所以同一個編號的數字可能會變';
COMMENT ON COLUMN "export"."v_real_estate_presales"."release_code" IS '哪一批公布的：114S2 是民國 114 年第 2 季的季檔，20261211 是 2026-12-11 公布的旬檔。旬檔的案件後來也會收進季檔，值沒變的留旬檔的日期；2026-10 以前的只有季檔，沒有每筆的公布日';
COMMENT ON COLUMN "export"."v_real_estate_presales"."county_code" IS '縣市的英文字母代碼';
COMMENT ON COLUMN "export"."v_real_estate_presales"."county_name" IS '縣市';
COMMENT ON COLUMN "export"."v_real_estate_presales"."township_name" IS '鄉鎮市區；新竹市、嘉義市來源只寫整個市；來源沒寫的是 null';
COMMENT ON COLUMN "export"."v_real_estate_presales"."transaction_target" IS 'land 土地；building 建物；land_building 房地；land_building_parking 房地加車位；parking 車位';
COMMENT ON COLUMN "export"."v_real_estate_presales"."address" IS '來源的土地位置或建物門牌，原文。較早的只寫到區段（例如 1～30 號）；來源打不出來的罕用字會是四碼英數（815b榔段）';
COMMENT ON COLUMN "export"."v_real_estate_presales"."transaction_date" IS '交易日（簽約）。照申報內容，有少數填錯的（未來的日期、幾十年前的日期）；日期不存在的是 null';
COMMENT ON COLUMN "export"."v_real_estate_presales"."project_name" IS '建案名稱；2018 年起才有';
COMMENT ON COLUMN "export"."v_real_estate_presales"."unit_label" IS '棟及號，原文；2018 年起才有';
COMMENT ON COLUMN "export"."v_real_estate_presales"."land_count" IS '土地筆數';
COMMENT ON COLUMN "export"."v_real_estate_presales"."building_count" IS '建物棟數';
COMMENT ON COLUMN "export"."v_real_estate_presales"."parking_count" IS '車位數';
COMMENT ON COLUMN "export"."v_real_estate_presales"."building_type" IS 'townhouse 透天厝；apartment 公寓（5 樓以下無電梯）；mid_rise 華廈（10 層以下有電梯）；high_rise 住宅大樓（11 層以上有電梯）；studio 套房；storefront 店面；office_building 辦公商業大樓；factory_office 廠辦；factory 工廠；warehouse 倉庫；farmhouse 農舍；other 其他。只賣土地的來源多半也寫其他';
COMMENT ON COLUMN "export"."v_real_estate_presales"."floor_label" IS '移轉或租賃的樓層，原文（六層，陽台；全）';
COMMENT ON COLUMN "export"."v_real_estate_presales"."total_floors" IS '總樓層數；來源沒寫或不是數字的是 null';
COMMENT ON COLUMN "export"."v_real_estate_presales"."main_use" IS '主要用途，原文';
COMMENT ON COLUMN "export"."v_real_estate_presales"."main_material" IS '主要建材，原文';
COMMENT ON COLUMN "export"."v_real_estate_presales"."land_area_sqm" IS '移轉的土地面積，平方公尺';
COMMENT ON COLUMN "export"."v_real_estate_presales"."building_area_sqm" IS '移轉的建物總面積，平方公尺，含公設；車位登記在建物裡的也算在內';
COMMENT ON COLUMN "export"."v_real_estate_presales"."bedroom_count" IS '房；填成五位數以上的是 null';
COMMENT ON COLUMN "export"."v_real_estate_presales"."living_room_count" IS '廳；同上';
COMMENT ON COLUMN "export"."v_real_estate_presales"."bathroom_count" IS '衛；同上';
COMMENT ON COLUMN "export"."v_real_estate_presales"."has_partition" IS '有沒有隔間';
COMMENT ON COLUMN "export"."v_real_estate_presales"."has_management_organization" IS '有沒有管理組織';
COMMENT ON COLUMN "export"."v_real_estate_presales"."urban_zoning" IS '都市土地使用分區，原文（住、商、工……，有的寫得比較細）';
COMMENT ON COLUMN "export"."v_real_estate_presales"."non_urban_zoning" IS '非都市土地使用分區，原文';
COMMENT ON COLUMN "export"."v_real_estate_presales"."non_urban_land_use" IS '非都市土地使用編定，原文';
COMMENT ON COLUMN "export"."v_real_estate_presales"."total_price_ntd" IS '總價，元，含車位';
COMMENT ON COLUMN "export"."v_real_estate_presales"."price_per_sqm" IS '單價，元/平方公尺；來源算好的：車位價有另外寫的，已經扣掉車位的價格和面積；沒有另外寫的是總價除以含車位的總面積，會偏低，算行情時建議排除 parking_count > 0 而 parking_price_ntd 是 null 的';
COMMENT ON COLUMN "export"."v_real_estate_presales"."parking_type" IS 'ramp_flat 坡道平面；ramp_mechanical 坡道機械；lift_flat 升降平面；lift_mechanical 升降機械；first_floor_flat 一樓平面；tower 塔式；other 其他；null 是沒有車位';
COMMENT ON COLUMN "export"."v_real_estate_presales"."parking_area_sqm" IS '車位面積，平方公尺；沒有車位或來源沒另外寫的是 null';
COMMENT ON COLUMN "export"."v_real_estate_presales"."parking_price_ntd" IS '車位總價，元；沒有車位或來源沒另外寫的是 null';
COMMENT ON COLUMN "export"."v_real_estate_presales"."cancelled_date" IS '解約日，有兩次的是最後一次；null 是沒有解約，2022 年底以前來源沒有這一欄';
COMMENT ON COLUMN "export"."v_real_estate_presales"."cancellation_scope" IS 'full 全部解約；partial 部分解約';
COMMENT ON COLUMN "export"."v_real_estate_presales"."note" IS '備註，原文：親友交易、增建、毛胚屋這些特殊情形寫在這裡，算行情前要先看';

CREATE TABLE "public"."real_estate_rental" (
    "transaction_no" TEXT NOT NULL,
    "release_code" TEXT NOT NULL,
    "county_code" TEXT NOT NULL,
    "county_name" TEXT NOT NULL,
    "township_name" TEXT,
    "transaction_target" TEXT,
    "address" TEXT,
    "lease_date" DATE,
    "lease_start_date" DATE,
    "lease_end_date" DATE,
    "rental_type" TEXT,
    "housing_service_type" TEXT,
    "land_count" INTEGER NOT NULL,
    "building_count" INTEGER NOT NULL,
    "parking_count" INTEGER NOT NULL,
    "building_type" TEXT,
    "floor_label" TEXT,
    "total_floors" INTEGER,
    "main_use" TEXT,
    "main_material" TEXT,
    "completion_date" DATE,
    "land_area_sqm" DECIMAL(14,2) NOT NULL,
    "building_area_sqm" DECIMAL(14,2) NOT NULL,
    "bedroom_count" INTEGER,
    "living_room_count" INTEGER,
    "bathroom_count" INTEGER,
    "has_partition" BOOLEAN,
    "has_management_organization" BOOLEAN,
    "has_elevator" BOOLEAN,
    "has_furniture" BOOLEAN,
    "has_building_manager" BOOLEAN,
    "equipment" TEXT,
    "urban_zoning" TEXT,
    "non_urban_zoning" TEXT,
    "non_urban_land_use" TEXT,
    "monthly_rent_ntd" BIGINT NOT NULL,
    "rent_per_sqm" INTEGER,
    "parking_type" TEXT,
    "parking_area_sqm" DECIMAL(14,2),
    "parking_rent_ntd" BIGINT,
    "note" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "real_estate_rental_pkey" PRIMARY KEY ("transaction_no")
);
CREATE INDEX "real_estate_rental_county_code_township_name_lease_date_idx" ON "public"."real_estate_rental"("county_code", "township_name", "lease_date");

CREATE VIEW "export"."v_real_estate_rentals" AS
SELECT
  "transaction_no",
  "release_code",
  "county_code",
  "county_name",
  "township_name",
  "transaction_target",
  "address",
  "lease_date",
  "lease_start_date",
  "lease_end_date",
  "rental_type",
  "housing_service_type",
  "land_count",
  "building_count",
  "parking_count",
  "building_type",
  "floor_label",
  "total_floors",
  "main_use",
  "main_material",
  "completion_date",
  "land_area_sqm",
  "building_area_sqm",
  "bedroom_count",
  "living_room_count",
  "bathroom_count",
  "has_partition",
  "has_management_organization",
  "has_elevator",
  "has_furniture",
  "has_building_manager",
  "equipment",
  "urban_zoning",
  "non_urban_zoning",
  "non_urban_land_use",
  "monthly_rent_ntd",
  "rent_per_sqm",
  "parking_type",
  "parking_area_sqm",
  "parking_rent_ntd",
  "note",
  "updated_at"
FROM "public"."real_estate_rental";

COMMENT ON VIEW "export"."v_real_estate_rentals" IS
  '租賃成交案件，一筆一列。內政部「不動產成交案件實際資訊」（實價登錄），2012 年 8 月起。每月 1、11、21 日公布一批旬檔，每季另有一個季檔。同一個編號後來又公布的是更正，留最新的；來源撤下的不會跟著刪。房東自己出租的不用申報，這裡多半是仲介、代管業者和社會住宅的案件，不能代表整個租屋市場';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."transaction_no" IS '來源的編號，一筆案件一個。後來公布的更正會蓋掉前面的，所以同一個編號的數字可能會變';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."release_code" IS '哪一批公布的：114S2 是民國 114 年第 2 季的季檔，20261211 是 2026-12-11 公布的旬檔。旬檔的案件後來也會收進季檔，值沒變的留旬檔的日期；2026-10 以前的只有季檔，沒有每筆的公布日';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."county_code" IS '縣市的英文字母代碼';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."county_name" IS '縣市';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."township_name" IS '鄉鎮市區；新竹市、嘉義市來源只寫整個市；來源沒寫的是 null';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."transaction_target" IS 'land 土地；building 建物；land_building 房地；land_building_parking 房地加車位；parking 車位；rental_house 租賃房屋；rental_house_parking 租賃房屋加車位（這兩個是租賃的新寫法）';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."address" IS '來源的土地位置或建物門牌，原文。較早的只寫到區段（例如 1～30 號）；來源打不出來的罕用字會是四碼英數（815b榔段）';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."lease_date" IS '租約簽訂日。照申報內容，有少數填錯的（未來的日期、幾十年前的日期）；日期不存在的是 null';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."lease_start_date" IS '租期開始；2023 年第 4 季起才有';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."lease_end_date" IS '租期結束';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."rental_type" IS 'whole_unit 整棟（戶）出租；whole_floor 分層出租；private_suite 獨立套房；shared_suite 分租套房；shared_room 分租雅房。2023 年第 4 季起才有';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."housing_service_type" IS '租賃住宅服務：social_managed 社會住宅代管；social_sublet 社會住宅包租轉租；general_managed 一般代管；general_leased 一般包租；general_sublet 一般轉租；null 是沒有或來源沒寫。2023 年第 4 季起才有';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."land_count" IS '土地筆數';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."building_count" IS '建物棟數';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."parking_count" IS '車位數';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."building_type" IS 'townhouse 透天厝；apartment 公寓（5 樓以下無電梯）；mid_rise 華廈（10 層以下有電梯）；high_rise 住宅大樓（11 層以上有電梯）；studio 套房；storefront 店面；office_building 辦公商業大樓；factory_office 廠辦；factory 工廠；warehouse 倉庫；farmhouse 農舍；other 其他。只賣土地的來源多半也寫其他';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."floor_label" IS '移轉或租賃的樓層，原文（六層，陽台；全）';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."total_floors" IS '總樓層數；來源沒寫或不是數字的是 null';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."main_use" IS '主要用途，原文';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."main_material" IS '主要建材，原文';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."completion_date" IS '建築完成日；來源沒寫或只寫到年月的是 null';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."land_area_sqm" IS '租賃的土地面積，平方公尺';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."building_area_sqm" IS '租賃的建物總面積，平方公尺，含公設；車位登記在建物裡的也算在內';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."bedroom_count" IS '房；填成五位數以上的是 null';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."living_room_count" IS '廳；同上';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."bathroom_count" IS '衛；同上';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."has_partition" IS '有沒有隔間';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."has_management_organization" IS '有沒有管理組織';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."has_elevator" IS '有沒有電梯；2023 年第 4 季起才有';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."has_furniture" IS '有沒有附傢俱';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."has_building_manager" IS '有沒有管理員；2023 年第 4 季起才有';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."equipment" IS '附屬設備，原文，用頓號分開；2023 年第 4 季起才有';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."urban_zoning" IS '都市土地使用分區，原文（住、商、工……，有的寫得比較細）';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."non_urban_zoning" IS '非都市土地使用分區，原文';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."non_urban_land_use" IS '非都市土地使用編定，原文';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."monthly_rent_ntd" IS '每月租金總額，元';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."rent_per_sqm" IS '每月租金，元/平方公尺；來源算好的：車位價有另外寫的，已經扣掉車位的價格和面積；沒有另外寫的是總價除以含車位的總面積，會偏低，算行情時建議排除 parking_count > 0 而 parking_rent_ntd 是 null 的';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."parking_type" IS 'ramp_flat 坡道平面；ramp_mechanical 坡道機械；lift_flat 升降平面；lift_mechanical 升降機械；first_floor_flat 一樓平面；tower 塔式；other 其他；null 是沒有車位';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."parking_area_sqm" IS '車位面積，平方公尺；沒有車位或來源沒另外寫的是 null';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."parking_rent_ntd" IS '車位租金，元；沒有車位或來源沒另外寫的是 null';
COMMENT ON COLUMN "export"."v_real_estate_rentals"."note" IS '備註，原文：親友交易、增建、毛胚屋這些特殊情形寫在這裡，算行情前要先看';

CREATE TABLE "public"."real_estate_release" (
    "release_code" TEXT NOT NULL,
    "sale_count" INTEGER NOT NULL,
    "presale_count" INTEGER NOT NULL,
    "rental_count" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "real_estate_release_pkey" PRIMARY KEY ("release_code")
);

COMMIT;
