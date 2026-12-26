-- 結婚、離婚分成異性和同性：戶政司舊的那支（ODRP010）只算異性，2020-09 起改用含同婚的 ODRP060。
-- 同一天早上才建的表，正式站還沒有資料、view 沒有讀者，所以直接改欄名、重建 view。
BEGIN;
SET LOCAL lock_timeout = '3s';

DROP VIEW "export"."v_monthly_township_populations";

ALTER TABLE "public"."monthly_township_population" RENAME COLUMN "marriage_count" TO "opposite_sex_marriage_count";
ALTER TABLE "public"."monthly_township_population" RENAME COLUMN "divorce_count" TO "opposite_sex_divorce_count";
ALTER TABLE "public"."monthly_township_population" ADD COLUMN "same_sex_marriage_count" INTEGER, ADD COLUMN "same_sex_divorce_count" INTEGER;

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
  "opposite_sex_marriage_count",
  "same_sex_marriage_count",
  "opposite_sex_divorce_count",
  "same_sex_divorce_count",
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
  '鄉鎮市區每月的戶數、人口、年齡層和出生、死亡、結婚、離婚（內政部戶政司，data.gov.tw 77140、131138、77132），一個（月份, township_code）一列，368 個鄉鎮市區，2018-01 起，從村里資料加總；早年高雄三民、鳳山分成兩個戶政事務所，已併回一個區。是戶籍人口，不是實際住在那裡的人。出生、死亡、結婚、離婚是當月登記的，不是當月發生的。由 monthly-township-population 匯入寫。';
COMMENT ON COLUMN "export"."v_monthly_township_populations"."township_code" IS '戶政司行政區代碼的前 8 碼';
COMMENT ON COLUMN "export"."v_monthly_township_populations"."county_code" IS '縣市的英文字母代碼，跟 v_monthly_new_mortgages_by_county 相同';
COMMENT ON COLUMN "export"."v_monthly_township_populations"."township_name" IS '鄉鎮市區名稱';
COMMENT ON COLUMN "export"."v_monthly_township_populations"."household_count" IS '戶數';
COMMENT ON COLUMN "export"."v_monthly_township_populations"."opposite_sex_marriage_count" IS '異性結婚對數；全部結婚對數要加上 same_sex_marriage_count';
COMMENT ON COLUMN "export"."v_monthly_township_populations"."same_sex_marriage_count" IS '同性結婚對數；2020-08 以前是 null，來源沒有給（2019-05-24 起可以登記）';
COMMENT ON COLUMN "export"."v_monthly_township_populations"."opposite_sex_divorce_count" IS '異性離婚對數；全部離婚對數要加上 same_sex_divorce_count';
COMMENT ON COLUMN "export"."v_monthly_township_populations"."same_sex_divorce_count" IS '同性離婚對數；2020-08 以前是 null，來源沒有給';
COMMENT ON COLUMN "export"."v_monthly_township_populations"."population_age_0_9" IS '0～9 歲。從這裡到 population_age_80_over 是十歲一層，加起來等於 population_total';
COMMENT ON COLUMN "export"."v_monthly_township_populations"."population_age_0_14" IS '0～14 歲，算扶養比用；跟十歲一層的欄位重疊，不要相加';
COMMENT ON COLUMN "export"."v_monthly_township_populations"."population_age_65_over" IS '65 歲以上，算扶養比用；跟十歲一層的欄位重疊，不要相加';
COMMENT ON COLUMN "export"."v_monthly_township_populations"."estimated_announcement_date" IS '推估公告日，不是真的公告日：次月 15 日。戶政司約次月 10 日前後公布，2026-11 的資料 2026-12-08 就有了，只看過這一次';

COMMIT;
