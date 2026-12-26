-- 發明專利的讓與紀錄（AI 選股實驗室 2026-12-26 要的）：v_invention_patents 的申請人是現在的權利人，要靠這份還原公告當時是誰。只加新表、新 view。
BEGIN;
SET LOCAL lock_timeout = '3s';

CREATE TABLE "public"."invention_patent_transfer" (
    "application_no" TEXT NOT NULL,
    "transfer_sequence" INTEGER NOT NULL,
    "transferor_names" TEXT[],
    "transferee_names" TEXT[],
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "invention_patent_transfer_pkey" PRIMARY KEY ("application_no","transfer_sequence")
);

CREATE VIEW "export"."v_invention_patent_transfers" AS
SELECT
  "application_no",
  "transfer_sequence",
  "transferor_names",
  "transferee_names",
  "updated_at"
FROM "public"."invention_patent_transfer";

COMMENT ON VIEW "export"."v_invention_patent_transfers" IS
  '發明專利在公報上公告過的讓與（智慧財產局，data.gov.tw 30128），一件專利的一次讓與一列（application_no, transfer_sequence），用 application_no 對 v_invention_patents。來源沒有讓與日期。每週整份更新。由 invention-patent-transfer 匯入寫。';
COMMENT ON COLUMN "export"."v_invention_patent_transfers"."transfer_sequence" IS '第幾次讓與，照來源順序，1 是最早';
COMMENT ON COLUMN "export"."v_invention_patent_transfers"."transferor_names" IS '讓與人，來源原文；自然人和認不出是機構的寫「個人」。transfer_sequence = 1 的就是公告當時的權利人；共有的專利可能只有其中一人讓與，只會列那一人。1980、1990 年代有些來源沒寫，是 null 或空陣列';
COMMENT ON COLUMN "export"."v_invention_patent_transfers"."transferee_names" IS '受讓人，寫法同 transferor_names';
COMMENT ON COLUMN "export"."v_invention_patents"."applicant_names" IS '全部權利人的中文名稱，照來源順序、來源原文。是抓的時候登記的名字，不是公告當時的：有辦登記的讓與、改名都會換成新的（例如 2021 年公告的專利寫著 2023 年才改的公司名），公告當時是誰看 v_invention_patent_transfers。自然人不存姓名，寫「個人」；來源沒有標，是看名稱判斷的，認不出是機構的也寫「個人」（名稱有「公司」的一定保留）。來源沒寫申請人的是空陣列';

COMMIT;
