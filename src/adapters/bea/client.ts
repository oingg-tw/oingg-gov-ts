import { OUTBOUND_USER_AGENT } from '@/shared/config';
import { fetchUpstream } from '@/shared/bronze';

// BEA（美國經濟分析局）的 NIPA 表。2026-12-21 起 FRED 的 fredgraph.csv 被 Akamai 擋成 403，使用者選了不用 key 的
// 原始來源，所以 GNP 平減指數改向 BEA 抓。BEA 不用 key 的路只剩這一條：
// - 整批檔（apps.bea.gov/national/Release/TXT/NipaDataQ.txt 等）不行：robots.txt 是 `Disallow: /`，/national/ 不在開放清單。
// - 正式 API（apps.bea.gov/api/）要申請 UserID。
// - 這裡用的是 iTable 網頁本身拿表格資料的 POST（/iTable/core/data/app/GetSteps），/iTable/ 在 robots.txt 的開放清單裡。
//   沒有公開文件，BEA 改了格式，parser 會丟錯（不會安靜寫錯）。同樣的請求回應逐 byte 相同（2026-12-21 實測），銅層照 sha256 去重。
// Last_Year 填超過最新一季的年份，BEA 會截到最新一季（2026-12-21 實測），所以填今年就好，跨年那幾週也不會出錯。
const GET_STEPS_URL = 'https://apps.bea.gov/iTable/core/data/app/GetSteps';
const NIPA_APP_ID = 19;

export const fetchNipaQuarterlyTable = async (tableListId: string, firstYear: number): Promise<string> => {
  const body = JSON.stringify({
    appid: NIPA_APP_ID,
    steps: [3],
    data: [
      ['categories', 'survey'],
      ['NIPA_Table_List', tableListId],
      ['First_Year', String(firstYear)],
      ['Last_Year', String(new Date().getUTCFullYear())],
      ['Scale', '0'],
      ['Series', 'Q'],
    ],
  });
  const response = await fetchUpstream(GET_STEPS_URL, 'json', {
    method: 'POST',
    headers: { 'User-Agent': OUTBOUND_USER_AGENT, 'Content-Type': 'application/json' },
    body,
  });
  if (!response.ok) {
    throw new Error(`BEA iTable 下載失敗：HTTP ${response.status}（NIPA_Table_List=${tableListId}）`);
  }
  return response.body.toString('utf8');
};
