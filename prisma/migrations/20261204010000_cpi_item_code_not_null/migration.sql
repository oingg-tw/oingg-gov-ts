-- CPI 細項 item_code 改 NOT NULL（使用者 2026-12-04 核准）。2026-11-24 先加成可為 null 的欄，讓上一版程式還能寫入；
-- 之後 PRD、DEV 都補齊了（各 44,070 列、81 個代碼、沒有 null），現行程式每列都寫。設了之後，退版回不寫這欄的
-- 00066-c5r，CPI 細項就寫不進去。
-- SET NOT NULL 會掃一次表並短暫拿 ACCESS EXCLUSIVE 鎖；lock_timeout 3s，等不到鎖就整支退回，不會卡住讀的人。
-- 欄位和 view 都不變。
BEGIN;
SET LOCAL lock_timeout = '3s';

ALTER TABLE "public"."monthly_cpi_item" ALTER COLUMN "item_code" SET NOT NULL;

COMMIT;
