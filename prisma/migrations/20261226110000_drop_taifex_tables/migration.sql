-- 期交所三支移交 oingg-taifex-ts（使用者 2026-12-26 定）。歷史已匯進它的正式庫（198、4,242、24 列，雙方核過 sha256），
-- 原始檔留在 gs://oingg-gov-bronze。先部署拿掉程式的版本、停掉排程，再套這個 migration。
BEGIN;
SET LOCAL lock_timeout = '3s';

DROP VIEW "export"."v_daily_futures_institutional_positions";
DROP VIEW "export"."v_daily_futures_large_trader_positions";
DROP VIEW "export"."v_daily_taiex_option_put_call_ratios";
DROP TABLE "public"."daily_futures_institutional_position";
DROP TABLE "public"."daily_futures_large_trader_position";
DROP TABLE "public"."daily_taiex_option_put_call_ratio";

COMMIT;
