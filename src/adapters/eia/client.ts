import { OUTBOUND_USER_AGENT } from '@/shared/config';
import { fetchUpstream } from '@/shared/bronze';

// 美國能源資訊署（EIA）的歷史資料頁，一頁就是整段歷史。同一份資料另有 xls（舊的二進位格式，要多裝套件才讀得了）和 API（要申請
// 金鑰），所以讀網頁表格；格式變了 parser 會丟錯。robots.txt 沒有擋 /dnav/。EIA 的資料是公有領域，請標示來源和發布日。
export const fetchEiaDailyHistoryPage = async (series: string): Promise<string> => {
  const response = await fetchUpstream(`https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?n=PET&s=${series}&f=D`, 'html', {
    headers: { 'User-Agent': OUTBOUND_USER_AGENT },
  });
  if (!response.ok) throw new Error(`EIA 歷史資料頁下載失敗：HTTP ${response.status}（${series}）`);
  return response.body.toString('utf8');
};
