import { OUTBOUND_USER_AGENT } from '@/shared/config';
import { fetchUpstream, lastModifiedOf } from '@/shared/bronze';
import { parseSourceNumber } from '@/shared/parseSourceValue';

// FRED（美國聖路易聯邦準備銀行的經濟資料庫）的序列 CSV 直連。這是 gov-ts 第一個非台灣來源
// （2026-09-22，使用者裁定放 gov-ts，定位從「台灣政府開放資料」擴大成「官方統計來源」）。
//
// 走的是 FRED 網站每個序列頁面上「Download data → CSV」那條固定路徑（fredgraph.csv?id=<序列代碼>），
// 不需要帳號或 API key；FRED 另有正式的 REST API（需免費 API key），使用者選了免 key 的路徑，跟
// DGBAS/SITCA 固定路徑檔案是同一種模式。2026-09-22 核對過 robots.txt：`User-agent: *` 只 Disallow
// /graph/fredgraph.png、/graph/image.php 這類圖檔跟搜尋頁，fredgraph.csv 不在內，Crawl-delay 1 秒
// （2026-10-30 起每天打、週日不跑；美國利率那支的三個序列循序抓）。回應有 Last-Modified header（FRED 每次更新序列會變），記進 ingestion_runs 的
// sourceLastModified，跟 SITCA 的做法一樣。
//
// CSV 格式（用 GNPDEF 真實檔案核對）：表頭 `observation_date,<序列代碼>`，之後每列 `YYYY-MM-DD,<值>`，
// 季資料的日期是該季第一天（1947-01-01 = 1947Q1）。FRED 的缺值標記是 "."（GNPDEF 整份沒有，但其他
// 序列有），parser 要處理。
const FRED_CSV_BASE_URL = 'https://fred.stlouisfed.org/graph/fredgraph.csv';

export interface FredCsvFetchResult {
  content: string;
  lastModified: Date | null;
}

export const fetchFredSeriesCsv = async (seriesId: string): Promise<FredCsvFetchResult> => {
  const url = `${FRED_CSV_BASE_URL}?id=${encodeURIComponent(seriesId)}`;
  const response = await fetchUpstream(url, 'csv', { headers: { 'User-Agent': OUTBOUND_USER_AGENT } });
  if (!response.ok) {
    throw new Error(`FRED CSV 下載失敗：HTTP ${response.status}（series=${seriesId}）`);
  }
  return { content: response.body.toString('utf8'), lastModified: lastModifiedOf(response) };
};

// 逐列解析成 [YYYY-MM-DD, 值]，"." 缺值跳過。用到的兩支每次匯入都整批刪除重建，所以表頭不符、格式不對的列和空結果
// 都丟錯：安靜跳過的話，被截斷或只有表頭的檔會把表寫空。checkDate 在解析值之前檢查每一列的日期，不合就由它丟錯。
export const parseFredCsv = (csv: string, seriesId: string, checkDate?: (date: string) => void): [string, number][] => {
  const lines = csv.replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim() !== '');
  if (lines[0] !== `observation_date,${seriesId}`) {
    throw new Error(`FRED ${seriesId} CSV 表頭不符（收到「${lines[0]}」），格式可能已變更。`);
  }

  const rows: [string, number][] = [];
  for (const line of lines.slice(1)) {
    const [date, rawValue, ...extra] = line.split(',');
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || rawValue === undefined || extra.length > 0) {
      throw new Error(`FRED ${seriesId} 有一列格式不對（「${line}」），檔案可能被截斷或格式已變更。`);
    }
    checkDate?.(date);
    const value = parseSourceNumber(rawValue, ['.'], `FRED ${seriesId} ${date}`);
    if (value === null) continue; // "." 是 FRED 的缺值標記
    rows.push([date, value]);
  }
  if (rows.length === 0) {
    throw new Error(`FRED ${seriesId} 沒有解析出任何觀測值，來源可能回了空結果。`);
  }
  return rows;
};
