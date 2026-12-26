import { OUTBOUND_USER_AGENT } from '@/shared/config';
import { fetchUpstream } from '@/shared/bronze';

// 內政部戶政司 OpenAPI（https://www.ris.gov.tw/rs-opendata/api/Main/docs/v1），不用金鑰。路徑是資料集編號加民國年月，一頁 2,000 列。
const RIS_BASE_URL = 'https://www.ris.gov.tw/rs-opendata/api/v1/datastore';
const NO_DATA = 'OD-0102-S'; // 查無資料：還沒公布，或早於有資料的月份

interface RisPage {
  responseCode: string;
  responseMessage: string;
  totalPage?: string | number;
  totalDataSize?: string | number;
  responseData?: Record<string, string>[];
}

/** 一個資料集一個月的全部村里；還沒公布回 null。每頁各自交給 reduce，不把整個月（人口那支約 40 MB）留在記憶體。 */
export const fetchRisMonth = async (dataset: string, rocPeriod: string, onRows: (rows: Record<string, string>[]) => void): Promise<number | null> => {
  let received = 0;
  for (let page = 1; ; page++) {
    const url = `${RIS_BASE_URL}/${dataset}/${rocPeriod}?page=${page}`;
    const response = await fetchUpstream(url, 'json', { headers: { 'User-Agent': OUTBOUND_USER_AGENT } });
    if (!response.ok) throw new Error(`戶政司 ${dataset} ${rocPeriod} 第 ${page} 頁下載失敗：HTTP ${response.status}`);
    const body = JSON.parse(response.body.toString('utf8').replaceAll('\uFEFF', '')) as RisPage; // 早年月份的第一個欄名夾了 BOM
    if (page === 1 && body.responseCode === NO_DATA) return null;
    if (!body.responseData || !Number(body.totalPage)) throw new Error(`戶政司 ${dataset} ${rocPeriod} 第 ${page} 頁的回應看不懂：${body.responseCode} ${body.responseMessage}`);
    if (body.responseData.some((row) => row.statistic_yyymm === undefined)) {
      throw new Error(`戶政司 ${dataset} ${rocPeriod} 的欄名不是英文；這種月份的 API 會掉第一個里，要改用 data.gov.tw 上那個月的檔案。`);
    }
    received += body.responseData.length;
    onRows(body.responseData);
    if (page >= Number(body.totalPage)) {
      if (received !== Number(body.totalDataSize)) throw new Error(`戶政司 ${dataset} ${rocPeriod} 收到 ${received} 列，來源說有 ${body.totalDataSize} 列。`);
      return received;
    }
  }
};
