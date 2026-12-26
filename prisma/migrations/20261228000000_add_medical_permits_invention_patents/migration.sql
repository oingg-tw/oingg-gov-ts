-- 藥品、醫療器材許可證，和核准公告的發明專利（使用者 2026-12-26 決定收，給選股研究用）。新表、新 view，不動既有的。
BEGIN;
SET LOCAL lock_timeout = '3s';

CREATE TABLE "public"."medical_product_permit" (
    "permit_no" TEXT NOT NULL,
    "product_type" TEXT NOT NULL,
    "applicant_name" TEXT,
    "applicant_tax_id" TEXT,
    "is_imported" BOOLEAN NOT NULL,
    "issue_date" DATE,
    "expiry_date" DATE NOT NULL,
    "cancellation_status" TEXT,
    "cancellation_date" DATE,
    "cancellation_reason" TEXT,
    "prior_permit_no" TEXT,
    "product_name_zh" TEXT,
    "product_name_en" TEXT,
    "drug_permit_kind" TEXT,
    "dispensing_class" TEXT,
    "device_class" INTEGER,
    "device_category" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "medical_product_permit_pkey" PRIMARY KEY ("permit_no")
);

CREATE VIEW "export"."v_medical_product_permits" AS
SELECT
  "permit_no",
  "product_type",
  "applicant_name",
  "applicant_tax_id",
  "is_imported",
  "issue_date",
  "issue_date" + 30 AS "estimated_announcement_date",
  "expiry_date",
  "cancellation_status",
  "cancellation_date",
  "cancellation_reason",
  "prior_permit_no",
  "product_name_zh",
  "product_name_en",
  "drug_permit_kind",
  "dispensing_class",
  "device_class",
  "device_category",
  "updated_at"
FROM "public"."medical_product_permit";

COMMENT ON VIEW "export"."v_medical_product_permits" IS
  '食藥署的藥品和醫療器材許可證（data.gov.tw 9122、9576），一張證（permit_no）一列，藥品 1963 年起、醫材 1974 年起，含已註銷的。每週更新。不含中藥。欄位是現在的狀態：申請商改名或統編更正會直接蓋掉。證在公司之間移轉時，舊證註銷（理由寫「移轉」）、另發新證，所以新證不一定是新產品，看 prior_permit_no。由 medical-product-permit 匯入寫。';
COMMENT ON COLUMN "export"."v_medical_product_permits"."permit_no" IS '許可證字號，來源原文';
COMMENT ON COLUMN "export"."v_medical_product_permits"."product_type" IS 'drug 藥品、medical_device 醫療器材';
COMMENT ON COLUMN "export"."v_medical_product_permits"."applicant_name" IS '申請商名稱，來源原文；很多是外商的臺灣子公司或代理商，也有寫到工廠的（「…新豐工廠」）。1980 年代以前有 29 張來源沒寫，是 null';
COMMENT ON COLUMN "export"."v_medical_product_permits"."applicant_tax_id" IS '申請商統編；null 是來源沒寫、遮住，或只寫了 4 碼';
COMMENT ON COLUMN "export"."v_medical_product_permits"."is_imported" IS '從字號判斷：「輸」是輸入 true，「製」是國內製造 false';
COMMENT ON COLUMN "export"."v_medical_product_permits"."issue_date" IS '發證日期；醫材有 5 張是 1911～1920 年，是來源寫錯，照原樣留著';
COMMENT ON COLUMN "export"."v_medical_product_permits"."estimated_announcement_date" IS '推估公告日，不是真的公告日：發證日後 30 天。檔案每週換，2026-12-22 的藥品檔最新一張是 12-03 發的（晚 19 天），所以往後估。註銷哪天公開的沒有估';
COMMENT ON COLUMN "export"."v_medical_product_permits"."expiry_date" IS '有效日期；過期了不一定有註銷';
COMMENT ON COLUMN "export"."v_medical_product_permits"."cancellation_status" IS 'null 沒有註銷、cancelled 已註銷、revoked 已廢止';
COMMENT ON COLUMN "export"."v_medical_product_permits"."cancellation_date" IS '註銷日期；有幾百張是來源狀態空白但有日期，或已註銷但沒有日期，照原樣留著';
COMMENT ON COLUMN "export"."v_medical_product_permits"."cancellation_reason" IS '註銷理由，來源原文，沒有統一寫法';
COMMENT ON COLUMN "export"."v_medical_product_permits"."prior_permit_no" IS '舊證字號，來源只給 8 碼數字，不是 permit_no 的寫法';
COMMENT ON COLUMN "export"."v_medical_product_permits"."drug_permit_kind" IS '許可證種類，來源原文：製劑、原料藥、菌疫、體外試劑、硬空膠囊、衛生材料；醫材是 null';
COMMENT ON COLUMN "export"."v_medical_product_permits"."dispensing_class" IS '藥品類別，來源原文（例：須由醫師處方使用、成藥）；醫材是 null';
COMMENT ON COLUMN "export"."v_medical_product_permits"."device_class" IS '醫療器材級數，1 風險最低、3 最高；沒寫是 null，藥品也是 null';
COMMENT ON COLUMN "export"."v_medical_product_permits"."device_category" IS '醫療器材主類別，來源原文（第一個）。2005、2006 年張數是前後年的好幾倍，多半是第一等級改要發證，不是廠商變多';

CREATE TABLE "public"."invention_patent" (
    "publication_no" TEXT NOT NULL,
    "patent_no" TEXT,
    "application_no" TEXT NOT NULL,
    "patent_title" TEXT,
    "applicant_names" TEXT[],
    "applicant_country_codes" TEXT[],
    "ipc_codes" TEXT[],
    "application_date" DATE NOT NULL,
    "early_publication_date" DATE,
    "announcement_date" DATE NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "invention_patent_pkey" PRIMARY KEY ("publication_no")
);

CREATE INDEX "invention_patent_announcement_date_idx" ON "public"."invention_patent"("announcement_date");

CREATE VIEW "export"."v_invention_patents" AS
SELECT
  "publication_no",
  "patent_no",
  "application_no",
  "patent_title",
  "applicant_names",
  "applicant_country_codes",
  "ipc_codes",
  "application_date",
  "early_publication_date",
  "announcement_date",
  "updated_at"
FROM "public"."invention_patent";

COMMENT ON VIEW "export"."v_invention_patents" IS
  '智慧財產局核准公告的發明專利（data.gov.tw 30126），一件（publication_no）一列，1973 年起，各國申請人都有。已經消滅、過期的也在；來源的消滅日是生效日、沒有登錄日，沒有收。不收發明人、代理人、地址。沒有統編，要用公司名稱比對。每週抓上個月和這個月公告的，更早的不再重抓。由 invention-patent 匯入寫。';
COMMENT ON COLUMN "export"."v_invention_patents"."publication_no" IS '公告號';
COMMENT ON COLUMN "export"."v_invention_patents"."patent_no" IS '證書號；早年有公告了但沒有證書號的，是 null';
COMMENT ON COLUMN "export"."v_invention_patents"."patent_title" IS '專利中文名稱';
COMMENT ON COLUMN "export"."v_invention_patents"."applicant_names" IS '全部申請人的中文名稱，照來源順序、來源原文。自然人不存姓名，寫「個人」；來源沒有標，是看名稱判斷的，認不出是機構的也寫「個人」（名稱有「公司」的一定保留）。來源沒寫申請人的是空陣列';
COMMENT ON COLUMN "export"."v_invention_patents"."applicant_country_codes" IS '申請人的國籍，兩碼（TW、KY……），順序跟 applicant_names 一樣';
COMMENT ON COLUMN "export"."v_invention_patents"."ipc_codes" IS '國際專利分類（例 G06F17/30），全部，照來源順序。第一個當作主要分類，來源沒有另外標';
COMMENT ON COLUMN "export"."v_invention_patents"."early_publication_date" IS '早期公開日：申請後約 18 個月公開申請內容的日子。核准得快的會晚於公告日（2024、2025 年約四分之一），也有還沒到、先排好的日子，所以不能單獨當可知悉日，要用公告日，或先確認這一天比公告日早。2002 年制度開始以前申請的、還沒排的是 null';
COMMENT ON COLUMN "export"."v_invention_patents"."announcement_date" IS '核准公告的日子，專利公報每月 1、11、21 日出刊';

COMMIT;
