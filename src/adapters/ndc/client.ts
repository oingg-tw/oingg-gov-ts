import AdmZip from 'adm-zip';
import { OUTBOUND_USER_AGENT } from '@/shared/config';
import { fetchUpstream } from '@/shared/bronze';

// 國發會景氣指標及燈號（data.gov.tw/dataset/6099），固定路徑 ZIP 檔案，不是正式 REST API。實際
// 打開 https://data.gov.tw/api/v2/rest/dataset/6099 查到的下載連結（2026-09-02）——這個 URL 本身
// 帶了一串 base64 編碼的路徑/檔名參數，是國發會下載服務自己的格式，不是我方拼出來的。
const BUSINESS_CYCLE_ZIP_URL =
  'https://ws.ndc.gov.tw/Download.ashx?u=LzAwMS9hZG1pbmlzdHJhdG9yLzEwL3JlbGZpbGUvNTc4MS82MzkyL2VhMjM1YmQ5LWQwNTItNGE2OS1hYmZjLWQ1Yzc4NWQzZDBlMi56aXA%3d&n=5pmv5rCj5oyH5qiZ5Y%2bK54eI6JmfLnppcA%3d%3d&icon=.zip';

// ZIP 裡有 11 個檔案（2026-09-02 用真實檔案核對過）：manifest.csv、主檔「景氣指標與燈號.csv」、四份構成項目，和各自的 schema。
// 構成項目 2026-12-22 起也收（使用者決定補總經歷史）；景氣對策信號那份跟其他三份重複，只拿來核對。
export const BUSINESS_CYCLE_FILES = {
  indicators: '景氣指標與燈號.csv',
  leading: '領先指標構成項目.csv',
  coincident: '同時指標構成項目.csv',
  lagging: '落後指標構成項目.csv',
  signal: '景氣對策信號構成項目.csv',
} as const;
export type BusinessCycleFiles = Record<keyof typeof BUSINESS_CYCLE_FILES, string>;

// 回傳各檔的 CSV 原始文字（UTF-8 with BOM，呼叫端自己處理 BOM/表頭）。ws.ndc.gov.tw 的 TLS 憑證正常
// （不像 ws.dgbas.gov.tw 那台主機，見 adapters/dgbas/client.ts 的說明），用一般 fetch 即可。
export const fetchBusinessCycleIndicatorFiles = async (): Promise<BusinessCycleFiles> => {
  const response = await fetchUpstream(BUSINESS_CYCLE_ZIP_URL, 'zip', { headers: { 'User-Agent': OUTBOUND_USER_AGENT } });
  if (!response.ok) {
    throw new Error(`國發會景氣指標 ZIP 下載失敗：HTTP ${response.status}`);
  }

  const zip = new AdmZip(response.body);
  const read = (name: string) => {
    const entry = zip.getEntry(name);
    if (!entry) throw new Error(`國發會景氣指標 ZIP 裡找不到「${name}」，格式可能已變更。`);
    return entry.getData().toString('utf8');
  };
  return Object.fromEntries(Object.entries(BUSINESS_CYCLE_FILES).map(([key, name]) => [key, read(name)])) as BusinessCycleFiles;
};

// 國發會「台灣歷次景氣循環峰谷日期」（data.gov.tw/dataset/39486），固定路徑 CSV，GODL v1。URL 是
// 打 https://data.gov.tw/api/v2/rest/dataset/39486 查到的 resourceDownloadUrl 原文（2026-10-10），
// 跟上面那支 ZIP 一樣是國發會下載服務自己的 base64 路徑格式。檔案只有十幾列、不定期更新。
const BUSINESS_CYCLE_REFERENCE_DATES_CSV_URL =
  'https://ws.ndc.gov.tw/Download.ashx?u=LzAwMS9hZG1pbmlzdHJhdG9yLzEwL3JlbGZpbGUvMC85ODYyL2VkNWU3NDAwLTM3OGYtNDA3YS05NmZhLWQ2ZGJkMjI0MzJkMS5jc3Y%3d&n=5Y%2bw54Gj5q235qyh5pmv5rCj5b6q55Kw5bOw6LC35pel5pyfLmNzdg%3d%3d&icon=..csv';

// 回傳 CSV 原始文字（UTF-8 with BOM，2026-10-10 實測）。
export const fetchBusinessCycleReferenceDatesCsv = async (): Promise<string> => {
  const response = await fetchUpstream(BUSINESS_CYCLE_REFERENCE_DATES_CSV_URL, 'csv', { headers: { 'User-Agent': OUTBOUND_USER_AGENT } });
  if (!response.ok) {
    throw new Error(`國發會景氣循環峰谷日期 CSV 下載失敗：HTTP ${response.status}`);
  }
  return response.body.toString('utf8');
};
