import prisma from '@/adapters/prisma/index';
import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { newVersions, parseMonthlyExportOrder, parseMonthlyExportOrderByProduct, type MonthlyExportOrderByProductPoint } from '@/domains/monthlyExportOrder/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 經濟部統計處「外銷訂單」（data.gov.tw 6845），平臺登記的下載網址，每月 20～23 日公布上個月（1 月的遇春節會拖到 3 月初），檔案是整段歷史。
const BASE_URL = 'https://service.moea.gov.tw/EE520/opendata';
const EXPORT_ORDER_CSV_URL = `${BASE_URL}/b.csv`;
export const EXPORT_DATASET = 'v_monthly_export_orders'; // = export view 名

// 分產品別，一類一個檔，也是整段歷史。代碼是經濟部自己的貨品代碼（見 data.gov.tw 62445 海外生產比），名稱要跟檔案裡的貨品別逐字相同。
// 經濟部還有「其他」（22），沒有放金額檔，所以 11 類加起來比總額少。
const PRODUCTS = [
  { code: '03', name: '化學品', file: '經濟部統計處_外銷訂單_化學品.csv' }, // 62442
  { code: '04', name: '塑膠、橡膠及其製品', file: '經濟部統計處_外銷訂單_塑橡膠製品.csv' }, // 62443
  { code: '07', name: '紡織品', file: '經濟部統計處_外銷訂單_紡織品.csv' }, // 124177
  { code: '10', name: '基本金屬及其製品', file: '經濟部統計處_外銷訂單_基本金屬.csv' }, // 88815
  { code: '11', name: '電子產品', file: '經濟部統計處_外銷訂單_電子產品.csv' }, // 16362
  { code: '12', name: '機械', file: '經濟部統計處_外銷訂單_機械.csv' }, // 88816
  { code: '13', name: '電機產品', file: '經濟部統計處_外銷訂單_電機產品.csv' }, // 162492
  { code: '14', name: '資訊與通信產品', file: '經濟部統計處_外銷訂單_資訊通訊產品.csv' }, // 16361
  { code: '16', name: '運輸工具及其設備', file: '統計處外銷訂單_運輸工具.csv' }, // 173802
  { code: '17', name: '光學器材', file: '經濟部統計處_外銷訂單_光學器材.csv' }, // 88817
  { code: '20', name: '礦產品', file: '經濟部統計處_外銷訂單_礦產品.csv' }, // 101461
];

export const ingestMonthlyExportOrder = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const { content, lastModified } = await fetchOpenDataCsv(EXPORT_ORDER_CSV_URL);
    const rows = parseMonthlyExportOrder(content);

    const byProduct: MonthlyExportOrderByProductPoint[] = [];
    for (const { code, name, file } of PRODUCTS) {
      const product = parseMonthlyExportOrderByProduct((await fetchOpenDataCsv(`${BASE_URL}/${file}`)).content, code, name);
      if (product.length === 0) throw new Error(`經濟部外銷訂單 ${name}：來源沒有任何資料列。`);
      byProduct.push(...product);
    }
    // 分產品別留修正前後的版本（使用者 2026-12-26 要的）：值變了才多一列，舊的不動。
    const stored = await prisma.monthlyExportOrderByProductVersion.findMany({
      select: { year: true, month: true, productCode: true, amountMillionUsd: true },
      orderBy: { firstSeenAt: 'asc' },
    });
    const firstSeenAt = new Date();
    const versions = newVersions(stored, byProduct).map((p) => ({ ...p, firstSeenAt }));

    return {
      tables: [
        { model: 'MonthlyExportOrder', keys: ['year', 'month'], rows },
        // ingestSeries 不收空的表；沒有修正就不寫
        ...(versions.length > 0
          ? [{ model: 'MonthlyExportOrderByProductVersion' as const, keys: ['year', 'month', 'productCode', 'firstSeenAt'], rows: versions }]
          : []),
      ],
      dates: rows.map((p) => monthStart(p.year, p.month)),
      sourceLastModified: lastModified,
    };
  });
