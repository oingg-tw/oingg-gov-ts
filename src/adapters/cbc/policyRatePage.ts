import { OUTBOUND_USER_AGENT } from '@/shared/config';
import { fetchUpstream } from '@/shared/bronze';

// 央行網站的「重貼現率」頁，列出最近 20 次調整。統計資料庫（EG28D01en）每月底才更新，升息後要等一兩週；這頁 2026-12-24 已經有
// 12-18 那筆，資料庫還停在 2024-03-22。央行網站有政府網站資料開放宣告（GODL v1）。平臺登記的 6022「央行貼放利率」CSV 不用：
// 一樣停在 2024-03，2020-03-20 還寫成 1.25（應為 1.125）。
const POLICY_RATE_PAGE_URL = 'https://www.cbc.gov.tw/tw/lp-640-1.html';

// 頁尾的更新日期每天都變，銅層比「內容跟上次一樣」時只看表格，不然天天都算新檔。
export const policyRateTable = (body: Buffer): string => {
  const html = body.toString('utf8');
  return /<table class="rwd-table">[\s\S]*?<\/table>/.exec(html)?.[0] ?? html;
};

export const fetchPolicyRatePage = async (): Promise<string> => {
  const response = await fetchUpstream(POLICY_RATE_PAGE_URL, 'html', { headers: { 'User-Agent': OUTBOUND_USER_AGENT } }, policyRateTable);
  if (!response.ok) throw new Error(`央行「重貼現率」頁下載失敗：HTTP ${response.status}（${POLICY_RATE_PAGE_URL}）`);
  return policyRateTable(response.body);
};
