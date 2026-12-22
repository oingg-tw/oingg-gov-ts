import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseMonthlyPurchasingManagersIndex } from '@/domains/monthlyPurchasingManagersIndex/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 國發會「臺灣採購經理人指數」（data.gov.tw 6100），平臺登記的下載網址原文，每月初更新，檔案是整段歷史。
const PMI_CSV_URL =
  'https://ws.ndc.gov.tw/Download.ashx?u=LzAwMS9hZG1pbmlzdHJhdG9yLzEwL3JlbGZpbGUvNTc4MS82MzkxL2JmOGE0ZWI3LTEwZmUtNGZhMC1iNjQ2LTMwZTg5MGQwMjE4YS5jc3Y%3d&n=6Ie654Gj5o6h6LO857aT55CG5Lq65oyH5pW4KHBtaeWPim5taSkuY3N2&icon=.csv';
export const EXPORT_DATASET = 'v_monthly_purchasing_managers_indices'; // = export view 名

export const ingestMonthlyPurchasingManagersIndex = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const { content } = await fetchOpenDataCsv(PMI_CSV_URL);
    const rows = parseMonthlyPurchasingManagersIndex(content);
    return {
      tables: [{ model: 'MonthlyPurchasingManagersIndex', keys: ['year', 'month'], rows }],
      dates: rows.map((p) => monthStart(p.year, p.month)),
      sourceLastModified: null, // 國發會每天零點重放同一個檔，Last-Modified 不是資料的發布日（2026-12-23 實測）
    };
  });
