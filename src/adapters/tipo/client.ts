import { OUTBOUND_USER_AGENT } from '@/shared/config';
import { fetchUpstream } from '@/shared/bronze';

// 智慧財產局「專利權狀態異動資料(發明)」API（data.gov.tw 30126）。tk 是平臺登記的下載網址裡公開附的，不是我們申請的；
// 哪天失效，到 cloud.tipo.gov.tw/S220/opdata 申請自己的。說明檔：/S220/opdata/api/file/oas。
const INVENTION_PATENTS_URL = 'https://cloud.tipo.gov.tw/S220/opdataapi/api/PatentRights?tk=43b47d07-4795-45d9-819a-9c71c72e4105&format=json&orderby=appl-no&applclass=1';
const PAGE_SIZE = 1000; // 2026-12-26 試過，一頁約 4～5 MB、3～5 秒

// publish 是核准公告、notice 是早期公開：說明檔的查詢參數寫 publishbdate「公告日期」、noticebdate「公開日期」，
// 2026-12-26 用公告日期查 9 個年代 8,172 件，publish-date 都在查的期間內
export interface TipoPatent {
  'publication-reference': { 'notice-date': string | null; 'publish-no': string; 'publish-date': string };
  'application-reference': { 'appl-no': string; 'appl-date': string };
  'patent-title': { 'patent-name-chinese': string | null };
  'patent-right': { 'patent-no': string | null; 'licence-date': string | null };
  parties: { applicants?: { '-sequence': number; 'chinese-name': string | null; 'english-country': string | null }[] | null };
  'classification-ipc'?: { '-sequence': number; 'ipc-full': string }[] | null;
}

interface PatentPage {
  status: string;
  message: string;
  'total-count': number;
  'tw-patent-rightsI'?: { patentcontent?: TipoPatent[] };
}

/** 公告日在這段期間的全部發明專利。每頁各自交給 onPage，不把原始回應留在記憶體。 */
export const fetchInventionPatents = async (from: string, to: string, onPage: (patents: TipoPatent[]) => void): Promise<void> => {
  let received = 0;
  for (;;) {
    const url = `${INVENTION_PATENTS_URL}&publishbdate=${from}&publishedate=${to}&top=${PAGE_SIZE}&skip=${received}`;
    const label = `智慧財產局發明專利（公告日 ${from}～${to}、第 ${received + 1} 件起）`;
    const response = await fetchUpstream(url, 'json', { headers: { 'User-Agent': OUTBOUND_USER_AGENT } });
    if (!response.ok) throw new Error(`${label}下載失敗：HTTP ${response.status}`);
    const body = JSON.parse(response.body.toString('utf8')) as PatentPage;
    const total = body['total-count'];
    if (body.status !== 'ok' || !Number.isInteger(total)) throw new Error(`${label}的回應看不懂：${body.status} ${body.message}`);
    if (total === 0) return;
    const patents = body['tw-patent-rightsI']?.patentcontent ?? [];
    if (patents.length === 0) throw new Error(`${label}：來源說有 ${total} 件，收到 ${received} 件就沒了。`);
    received += patents.length;
    onPage(patents);
    if (received >= total) return;
  }
};
