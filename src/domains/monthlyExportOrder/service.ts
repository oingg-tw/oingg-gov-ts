import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseMonthlyExportOrder } from '@/domains/monthlyExportOrder/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 經濟部統計處「外銷訂單」（data.gov.tw 6845），平臺登記的下載網址，每月 20～23 日公布上個月，檔案是整段歷史。
const EXPORT_ORDER_CSV_URL = 'https://service.moea.gov.tw/EE520/opendata/b.csv';
export const EXPORT_DATASET = 'v_monthly_export_orders'; // = export view 名

export const ingestMonthlyExportOrder = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const { content, lastModified } = await fetchOpenDataCsv(EXPORT_ORDER_CSV_URL);
    const rows = parseMonthlyExportOrder(content);
    return {
      tables: [{ model: 'MonthlyExportOrder', keys: ['year', 'month'], rows }],
      dates: rows.map((p) => monthStart(p.year, p.month)),
      sourceLastModified: lastModified,
    };
  });
