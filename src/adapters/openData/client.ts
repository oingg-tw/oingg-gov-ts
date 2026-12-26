import { OUTBOUND_USER_AGENT } from '@/shared/config';
import { fetchUpstream, lastModifiedOf } from '@/shared/bronze';

// 固定網址的 CSV（預設 UTF-8，有沒有 BOM 都可以；臺北市的是 Big5），不用金鑰：投信投顧公會、央行牌告利率、聯徵中心、經濟部、國發會 PMI、期交所、評議中心、勞動部、美國財政部共用。

export interface OpenDataCsv {
  content: string;
  // 伺服器回應的 Last-Modified header，轉成的日期——這是「來源那邊實際更新這個檔案的時間」，
  // 不是我們 ingest 的時間。實測發現 fund_basic_info 這份月快照的真實發布時間跟月底有明顯落差
  // （7月資料的 Last-Modified 是8月18日），累積多次這個欄位的紀錄，才能之後回頭校準排程時間，
  // 不用每次都手動 curl -I 去查。可能是 null——不是每個回應都保證有這個 header。
  lastModified: Date | null;
}

export const fetchOpenDataCsv = async (url: string, encoding: 'utf-8' | 'big5' = 'utf-8', headers: Record<string, string> = {}): Promise<OpenDataCsv> => {
  const response = await fetchUpstream(url, 'csv', { headers: { 'User-Agent': OUTBOUND_USER_AGENT, ...headers } });
  if (!response.ok) {
    throw new Error(`開放資料 CSV 下載失敗：HTTP ${response.status}（url=${url}）`);
  }
  const content = new TextDecoder(encoding).decode(response.body); // TextDecoder 會去掉 BOM，第一欄的名稱才比得到
  return { content, lastModified: lastModifiedOf(response) };
};

/** data.gov.tw 上一個資料集登記的全部 CSV 網址。給「一年一個檔、網址每年都是新的」的資料集用，不用每年回來補網址。 */
export const fetchPlatformCsvUrls = async (datasetId: number): Promise<string[]> => {
  const url = `https://data.gov.tw/api/v2/rest/dataset/${datasetId}`;
  const response = await fetchUpstream(url, 'json', { headers: { 'User-Agent': OUTBOUND_USER_AGENT } });
  if (!response.ok) throw new Error(`政府資料開放平臺的資料集登記下載失敗：HTTP ${response.status}（url=${url}）`);
  const { result } = JSON.parse(response.body.toString('utf8')) as { result?: { distribution?: { resourceFormat: string; resourceDownloadUrl: string }[] } };
  const urls = (result?.distribution ?? []).filter((d) => d.resourceFormat === 'CSV').map((d) => d.resourceDownloadUrl);
  if (urls.length === 0) throw new Error(`政府資料開放平臺的資料集 ${datasetId} 沒有登記 CSV，登記的格式可能已變更。`);
  return urls;
};
