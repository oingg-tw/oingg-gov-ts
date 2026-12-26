-- 發明專利改用申請號當主鍵、加發證日。同一個公告號會有兩件：專利被撤銷後由真正的權利人重新取得，來源沿用原本的公告號和公告日
-- （例 I738573：2021-09-01 公告，2026-01-13 才發給新的權利人）。今天剛上線、還在回補，清空重抓；還沒有讀者。
BEGIN;
SET LOCAL lock_timeout = '3s';

DROP VIEW "export"."v_invention_patents";
TRUNCATE "public"."invention_patent";
ALTER TABLE "public"."invention_patent" DROP CONSTRAINT "invention_patent_pkey";
ALTER TABLE "public"."invention_patent" ADD COLUMN "certificate_date" DATE;
ALTER TABLE "public"."invention_patent" ADD CONSTRAINT "invention_patent_pkey" PRIMARY KEY ("application_no");

CREATE VIEW "export"."v_invention_patents" AS
SELECT
  "application_no",
  "publication_no",
  "patent_no",
  "patent_title",
  "applicant_names",
  "applicant_country_codes",
  "ipc_codes",
  "application_date",
  "early_publication_date",
  "announcement_date",
  "certificate_date",
  "updated_at"
FROM "public"."invention_patent";

COMMENT ON VIEW "export"."v_invention_patents" IS
  '智慧財產局核准公告的發明專利（data.gov.tw 30126），一件（application_no）一列，1973 年起，各國申請人都有。已經消滅、過期的也在；來源的消滅日是生效日、沒有登錄日，沒有收。不收發明人、代理人、地址。沒有統編，要用公司名稱比對。每週抓上個月和這個月公告的，更早的不再重抓。由 invention-patent 匯入寫。';
COMMENT ON COLUMN "export"."v_invention_patents"."publication_no" IS '公告號；大多一件一號，撤銷後由真正的權利人重新取得的，會跟原專利相同';
COMMENT ON COLUMN "export"."v_invention_patents"."patent_no" IS '證書號；早年有公告了但沒有證書號的，是 null';
COMMENT ON COLUMN "export"."v_invention_patents"."patent_title" IS '專利中文名稱';
COMMENT ON COLUMN "export"."v_invention_patents"."applicant_names" IS '全部申請人的中文名稱，照來源順序、來源原文。自然人不存姓名，寫「個人」；來源沒有標，是看名稱判斷的，認不出是機構的也寫「個人」（名稱有「公司」的一定保留）。來源沒寫申請人的是空陣列';
COMMENT ON COLUMN "export"."v_invention_patents"."applicant_country_codes" IS '申請人的國籍，兩碼（TW、KY……），順序跟 applicant_names 一樣';
COMMENT ON COLUMN "export"."v_invention_patents"."ipc_codes" IS '國際專利分類（例 G06F17/30），全部，照來源順序。第一個當作主要分類，來源沒有另外標';
COMMENT ON COLUMN "export"."v_invention_patents"."early_publication_date" IS '早期公開日：申請後約 18 個月公開申請內容的日子。核准得快的會晚於公告日（2024、2025 年約四分之一），也有還沒到、先排好的日子，所以不能單獨當可知悉日，要用公告日，或先確認這一天比公告日早。2002 年制度開始以前申請的、還沒排的是 null';
COMMENT ON COLUMN "export"."v_invention_patents"."announcement_date" IS '核准公告的日子，專利公報每月 1、11、21 日出刊。撤銷後重新取得的專利寫的是原專利的公告日，看 certificate_date';
COMMENT ON COLUMN "export"."v_invention_patents"."certificate_date" IS '發證日。2004-07 以後正常等於 announcement_date，比它晚的是撤銷後由真正的權利人重新取得，可知悉日要用這一天；更早的專利是公告約四個月後才發證，可知悉日仍用公告日。沒領證的是 null';

COMMIT;
