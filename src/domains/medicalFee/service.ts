import prisma from '@/adapters/prisma/index';
import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseHospitalSelfPayDevicePrice, parseNhiMedicalServiceFee, type HospitalSelfPayDevicePricePoint } from '@/domains/medicalFee/parser';
import { ingestSeries } from '@/shared/ingestSeries';

// 健保署「民眾自付差額品項收費情形」（data.gov.tw 127336）和「醫療服務給付項目及支付標準」（174450），平臺登記的 CSV 下載網址，每天更新。
const FILES = 'https://info.nhi.gov.tw/api/iode0000s01/Dataset?rId=';
const MIN_ROWS = { prices: 15_000, fees: 4_000 }; // 2026-12-26 是 24,614 和 6,328 列；少太多就是檔案不完整，不能拿來刪資料庫裡的列
export const EXPORT_DATASET = 'v_hospital_self_pay_device_prices'; // = export view 名；v_nhi_medical_service_fees 同一次匯入寫

/** 兩個檔都是現況：院所不再提供的品項、沒有訂結束日就被拿掉的給付項目，要跟著刪。已經過期的支付標準留著當歷史。 */
const removeGone = async (prices: HospitalSelfPayDevicePricePoint[], serviceCodes: string[]): Promise<void> => {
  const removed = await prisma.$executeRaw`
    DELETE FROM "public"."hospital_self_pay_device_price" t
    WHERE NOT EXISTS (
      SELECT 1 FROM unnest(${prices.map((p) => p.hospitalCode)}::text[], ${prices.map((p) => p.itemCode)}::text[]) AS k(hospital_code, item_code)
      WHERE k.hospital_code = t.hospital_code AND k.item_code = t.item_code
    )`;
  const abolished = await prisma.$executeRaw`
    DELETE FROM "public"."nhi_medical_service_fee" t
    WHERE t.effective_to IS NULL AND NOT EXISTS (SELECT 1 FROM unnest(${serviceCodes}::text[]) AS k(service_code) WHERE k.service_code = t.service_code)`;
  console.log(`[medical-fee] 來源已經沒有的：院所收費 ${removed} 列、支付標準 ${abolished} 列`);
};

export const ingestMedicalFee = async () => {
  let prices: HospitalSelfPayDevicePricePoint[] = [];
  let serviceCodes: string[] = [];
  const result = await ingestSeries(EXPORT_DATASET, async () => {
    const priceFile = await fetchOpenDataCsv(`${FILES}A21030000I-E4200F-001`);
    prices = parseHospitalSelfPayDevicePrice(priceFile.content);
    const fees = parseNhiMedicalServiceFee((await fetchOpenDataCsv(`${FILES}A21030000I-D20021-001`)).content);
    if (prices.length < MIN_ROWS.prices || fees.length < MIN_ROWS.fees) throw new Error(`健保署的檔案只有 ${prices.length} 和 ${fees.length} 列，比平常少很多，可能不完整。`);
    serviceCodes = fees.map((f) => f.serviceCode);
    return {
      tables: [
        { model: 'HospitalSelfPayDevicePrice', keys: ['hospitalCode', 'itemCode'], rows: prices },
        { model: 'NhiMedicalServiceFee', keys: ['serviceCode', 'effectiveFrom'], rows: fees },
      ],
      dates: [new Date(new Date().toISOString().slice(0, 10))], // 現況表，資料日就是抓的那天
      sourceLastModified: priceFile.lastModified,
    };
  });
  if (result.success) await removeGone(prices, serviceCodes);
  return result;
};
