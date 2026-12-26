import { OUTBOUND_USER_AGENT } from '@/shared/config';
import { fetchUpstream, lastModifiedOf } from '@/shared/bronze';

// 固定網址的 CSV（預設 UTF-8，有沒有 BOM 都可以；臺北市的是 Big5），不用金鑰：投信投顧公會、央行牌告利率、聯徵中心、經濟部、國發會 PMI、評議中心、勞動部、美國財政部共用。

export interface OpenDataCsv {
  content: string;
  // 伺服器回應的 Last-Modified header，轉成的日期——這是「來源那邊實際更新這個檔案的時間」，
  // 不是我們 ingest 的時間。實測發現 fund_basic_info 這份月快照的真實發布時間跟月底有明顯落差
  // （7月資料的 Last-Modified 是8月18日），累積多次這個欄位的紀錄，才能之後回頭校準排程時間，
  // 不用每次都手動 curl -I 去查。可能是 null——不是每個回應都保證有這個 header。
  lastModified: Date | null;
}

export const fetchOpenDataCsv = async (url: string, encoding: 'utf-8' | 'big5' = 'utf-8'): Promise<OpenDataCsv> => {
  const response = await fetchUpstream(url, 'csv', { headers: { 'User-Agent': OUTBOUND_USER_AGENT } });
  if (!response.ok) {
    throw new Error(`開放資料 CSV 下載失敗：HTTP ${response.status}（url=${url}）`);
  }
  const content = new TextDecoder(encoding).decode(response.body); // TextDecoder 會去掉 BOM，第一欄的名稱才比得到
  return { content, lastModified: lastModifiedOf(response) };
};
