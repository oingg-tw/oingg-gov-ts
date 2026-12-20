import { OUTBOUND_USER_AGENT } from '@/shared/config';
import { fetchUpstream, lastModifiedOf } from '@/shared/bronze';

// 聯準會理事會（Board of Governors）網站的 Open Market Operations 頁，列出 FOMC 歷次調整聯邦基金目標利率（或區間）的
// 生效日和水準。2026-12-21 起 FRED 的 fredgraph.csv 被 Akamai 擋成 403，使用者選不用 key 的原始來源，所以改抓這裡。
// - 主頁是 2003 年以後，archive 頁是 1990～2002 年；1990-07-13 以前（FRED 的 DFEDTAR 從 1982-09-27 起）網站上沒有。
// - 聯準會的 Data Download Program 有 Policy Rates 的 CSV，但 2027-03-31 起不提供、2027-07-01 整個下架（官方改導向 FRED），所以不用。
// - www.federalreserve.gov 沒有 robots.txt（回 404）。兩頁循序抓，一天只跑一次。回應有 Last-Modified。
const OPEN_MARKET_PAGES = [
  'https://www.federalreserve.gov/monetarypolicy/openmarket.htm',
  'https://www.federalreserve.gov/monetarypolicy/openmarket_archive.htm',
];

// 網站在 Cloudflare 後面，每次回應都在頁尾插一段腳本，裡面的 __CF$cv$params（ray id、時間）和 main.js?ray= 每次不同。
// 銅層比「內容跟上次一樣」時要拿掉，不然天天都算新檔（2026-12-21 比過兩次回應，只差這兩處）。解析不讀這段。
export const withoutCloudflareParams = (body: Buffer): string =>
  body.toString('utf8').replace(/window\.__CF\$cv\$params=\{[^}]*\}|\?ray=[0-9a-f]+/g, '');

export interface FedPage {
  html: string;
  lastModified: Date | null;
}

export const fetchOpenMarketPages = async (): Promise<FedPage[]> => {
  const pages: FedPage[] = [];
  for (const url of OPEN_MARKET_PAGES) {
    const response = await fetchUpstream(url, 'html', { headers: { 'User-Agent': OUTBOUND_USER_AGENT } }, withoutCloudflareParams);
    if (!response.ok) throw new Error(`聯準會網頁下載失敗：HTTP ${response.status}（${url}）`);
    pages.push({ html: response.body.toString('utf8'), lastModified: lastModifiedOf(response) });
  }
  return pages;
};
