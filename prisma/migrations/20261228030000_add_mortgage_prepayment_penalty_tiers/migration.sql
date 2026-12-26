-- 房貸提前清償違約金整理成數字（網頁前端的選貸頁 2026-12-26 要的，欄名數據中台同日核過）。只加新表、新 view，舊 view 尾端多一欄。
-- 部署後要手動觸發一次 bank-prepayment-penalty 才有資料（這支不排程）。
BEGIN;
SET LOCAL lock_timeout = '3s';

CREATE TABLE "public"."mortgage_prepayment_penalty_tier" (
    "bank_name" TEXT NOT NULL,
    "plan_ordinal" INTEGER NOT NULL,
    "plan_name" TEXT,
    "from_month" INTEGER NOT NULL,
    "to_month" INTEGER,
    "penalty_rate_pct" DECIMAL(8,4) NOT NULL,
    "penalty_base" TEXT,
    "penalty_trigger" TEXT NOT NULL,
    "data_date" DATE NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mortgage_prepayment_penalty_tier_pkey" PRIMARY KEY ("bank_name","plan_ordinal","from_month","penalty_trigger")
);

ALTER TABLE "public"."bank_prepayment_penalty" ADD COLUMN "mortgage_tier_missing_reason" TEXT;

CREATE VIEW "export"."v_mortgage_prepayment_penalty_tiers" AS
SELECT
  "bank_name",
  "plan_ordinal",
  "plan_name",
  "from_month",
  "to_month",
  "penalty_rate_pct",
  "penalty_base",
  NULLIF("penalty_trigger", 'none') AS "penalty_trigger",
  "data_date",
  "updated_at"
FROM "public"."mortgage_prepayment_penalty_tier";

COMMENT ON VIEW "export"."v_mortgage_prepayment_penalty_tiers" IS
  '各銀行房貸提前清償違約金，一家銀行、一種方案、一段期間、一種收取情況一列（bank_name, plan_ordinal, from_month, penalty_trigger）。來源只有文字（v_bank_prepayment_penalties.mortgage_penalty_terms），比率和算法是 gov 逐家讀原文整理的，不是來源的欄位；只有 data_date 那一版的現況，實際以借款人的合約為準。過了最後一段期間就不收。沒有列的銀行，原因在 v_bank_prepayment_penalties.mortgage_tier_missing_reason，不能當成免收';
COMMENT ON COLUMN "export"."v_mortgage_prepayment_penalty_tiers"."bank_name" IS '銀行簡稱，同 v_bank_prepayment_penalties.bank_name';
COMMENT ON COLUMN "export"."v_mortgage_prepayment_penalty_tiers"."plan_ordinal" IS '這家的第幾種方案，照原文順序，從 1 開始；借款人只適用其中一種';
COMMENT ON COLUMN "export"."v_mortgage_prepayment_penalty_tiers"."plan_name" IS '方案名稱，原文用詞；只有一種方案的是 null';
COMMENT ON COLUMN "export"."v_mortgage_prepayment_penalty_tiers"."from_month" IS '撥款後第幾個月開始，含；第一年是 1～12';
COMMENT ON COLUMN "export"."v_mortgage_prepayment_penalty_tiers"."to_month" IS '撥款後第幾個月為止，含；null 是沒有期限，只有免收的方案會這樣';
COMMENT ON COLUMN "export"."v_mortgage_prepayment_penalty_tiers"."penalty_rate_pct" IS '違約金比率，百分比（1 = 1%），乘 penalty_base。penalty_rate_pct = 0 且 to_month 是 null = 整段期間免收';
COMMENT ON COLUMN "export"."v_mortgage_prepayment_penalty_tiers"."penalty_base" IS '乘哪個金額：prepaid_principal 提前還的本金；principal_repaid_in_3_months_before_release 塗銷抵押權前三個月內還的本金（永豐是還清前三個月），多數銀行寫明不含每月正常攤還；outstanding_principal 還清時的貸款餘額；average_outstanding_principal_3_months 還清前三個月月底餘額的平均；original_loan_amount 原貸款金額。免收的是 null';
COMMENT ON COLUMN "export"."v_mortgage_prepayment_penalty_tiers"."penalty_trigger" IS '什麼情況才收：any_prepayment 提前還一部分就收，全部還清也收（含原文沒有限定要全部還清的）；partial_repayment 只還一部分時；full_repayment 全部還清時；lien_release 還清並塗銷抵押權（或領清償證明）時。免收的是 null';
COMMENT ON COLUMN "export"."v_mortgage_prepayment_penalty_tiers"."data_date" IS '來源的資料更新年月日';

CREATE OR REPLACE VIEW "export"."v_bank_prepayment_penalties" AS
SELECT
  "bank_name",
  "mortgage_penalty_terms",
  "auto_loan_penalty_terms",
  "personal_loan_penalty_terms",
  "data_date",
  "updated_at",
  "mortgage_tier_missing_reason"
FROM "public"."bank_prepayment_penalty";

COMMENT ON COLUMN "export"."v_bank_prepayment_penalties"."mortgage_tier_missing_reason" IS 'v_mortgage_prepayment_penalty_tiers 沒有這家的原因：source_error 來源把別家的文字貼進這一格；not_offered 未承作；not_a_rate 照月付金的期數收，不是百分比；rate_missing 原文的比率是空白；period_missing 原文有比率、沒寫各適用多久。有列的是 null';

-- 2001 年 9 月以前公報不是每月 1、11、21 日出刊，原本的說明寫太滿
COMMENT ON COLUMN "export"."v_invention_patents"."announcement_date" IS '核准公告的日子。專利公報每月 1、11、21 日出刊；2001-09 以前也有其他日子。撤銷後重新取得的專利寫的是原專利的公告日，看 certificate_date';

COMMIT;
