import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseMonthlyTaipeiHousingPriceIndex } from '@/domains/monthlyTaipeiHousingPriceIndex/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 臺北市政府地政局「臺北市住宅價格月指數」（data.gov.tw 121381），平臺登記的下載網址（Big5），整段歷史，約晚三個月。
const INDEX_CSV_URL = 'https://data.taipei/api/dataset/ce4ea2c6-6334-44f8-945a-5705492b187d/resource/02c7bb70-2113-4daf-81d3-5c14b9ae26df/download';
export const EXPORT_DATASET = 'v_monthly_taipei_housing_price_indices'; // = export view 名

export const ingestMonthlyTaipeiHousingPriceIndex = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const { content, lastModified } = await fetchOpenDataCsv(INDEX_CSV_URL, 'big5');
    const rows = parseMonthlyTaipeiHousingPriceIndex(content);
    return {
      tables: [{ model: 'MonthlyTaipeiHousingPriceIndex', keys: ['year', 'month', 'housingType'], rows }],
      dates: rows.map((p) => monthStart(p.year, p.month)),
      sourceLastModified: lastModified,
    };
  });
