import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseMonthlyEinvoiceSales } from '@/domains/monthlyEinvoiceSales/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 財政部財政資訊中心「消費通路發票統計」（data.gov.tw 24826），平臺登記的下載網址，整段歷史，約晚兩個月。平臺寫的更新日停在 2023 年，檔案其實每月都換。
const EINVOICE_CSV_URL =
  'https://dataset.einvoice.nat.gov.tw/ods/portal/ODS303W/download/0DBDAF6E-5E44-49A8-8528-E22648B2F32E/17/4A1A0DA1-9C2B-4871-9B49-B742136B052D/0/?fileType=csv';
export const EXPORT_DATASET = 'v_monthly_einvoice_sales_by_county'; // = export view 名

export const ingestMonthlyEinvoiceSales = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const { content, lastModified } = await fetchOpenDataCsv(EINVOICE_CSV_URL);
    const rows = parseMonthlyEinvoiceSales(content);
    return {
      tables: [{ model: 'MonthlyEinvoiceSales', keys: ['year', 'month', 'countyCode', 'einvoiceIndustryName', 'usesCarrier'], rows }],
      dates: rows.map((p) => monthStart(p.year, p.month)),
      sourceLastModified: lastModified,
    };
  });
