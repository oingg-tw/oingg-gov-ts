-- 使用者 2026-12-26 定：健保署擋雲端，醫療費用兩張表不收（正式站一直是空的、沒有讀者）；保險公司和稅率表留現在這一份當固定資料。
BEGIN;
SET LOCAL lock_timeout = '3s';

DROP VIEW "export"."v_hospital_self_pay_device_prices";
DROP VIEW "export"."v_nhi_medical_service_fees";
DROP TABLE "public"."hospital_self_pay_device_price";
DROP TABLE "public"."nhi_medical_service_fee";

COMMENT ON VIEW "export"."v_quarterly_insurer_financials" IS
  '各家保險公司的財務報表摘要（保險業公開資訊觀測站，data.gov.tw 7190），一個（year, quarter, insurer_name）一列。固定資料，只有 2026 年第 3 季這一份，不再更新；已經結束或合併的公司停在它的最後一季。由 insurer-financial 匯入寫。';
COMMENT ON VIEW "export"."v_annual_insurer_business_overviews" IS
  '各家保險公司每年的市占率、保費和理賠（保險業公開資訊觀測站，data.gov.tw 7193、7194），一個（year, insurer_name）一列。固定資料，只有 2025 年這一份，不再更新；已經結束的公司停在它的最後一年。由 insurer-financial 匯入寫。';
COMMENT ON VIEW "export"."v_estate_gift_tax_brackets" IS
  '遺產稅、贈與稅歷年的稅率級距、免稅額和扣除額（財政部賦稅署，data.gov.tw 133609），一個（tax_type, effective_from, bracket_order）一列，1995 年起。免稅額和扣除額同一段期間每一級都一樣。固定資料，2026-12-26 的版本，不再更新，正式計算前要對照財政部公告。由 annual-income-tax 匯入寫。';
COMMENT ON VIEW "export"."v_property_tax_rates" IS
  '房屋稅、地價稅、土地增值稅、契稅的歷年法定稅率（財政部賦稅署，data.gov.tw 135899、136321、136322、135901），一個（tax_type, effective_from, item_order）一列。土地增值稅長期持有的減徵沒有在內。固定資料，2026-12-26 的版本，不再更新，正式計算前要對照法規。由 annual-income-tax 匯入寫。';

COMMIT;
