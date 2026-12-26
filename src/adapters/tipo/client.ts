import { OUTBOUND_USER_AGENT } from '@/shared/config';
import { fetchUpstream } from '@/shared/bronze';

// 智慧財產局的專利 API：「專利權狀態異動資料(發明)」（data.gov.tw 30126）、「專利案件讓與紀錄」（30128）。tk 是平臺登記的下載網址裡公開附的，不是我們申請的；
// 哪天失效，到 cloud.tipo.gov.tw/S220/opdata 申請自己的。說明檔：/S220/opdata/api/file/oas。
const API_URL = 'https://cloud.tipo.gov.tw/S220/opdataapi/api';
const INVENTIONS = 'tk=43b47d07-4795-45d9-819a-9c71c72e4105&format=json&orderby=appl-no&applclass=1';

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

export interface TipoTransfer {
  'appl-no': string;
  alteration: {
    '-sequence': number;
    'alteration-id1s': { '-sequence': number; 'alteration-name1': string | null }[] | null; // 讓與人
    'alteration-id2s': { '-sequence': number; 'alteration-name2': string | null }[] | null; // 受讓人
  }[];
}

type Page<T> = { status: string; message: string; 'total-count': number } & Record<string, { patentcontent?: T[] } | undefined>;

/** 一頁一頁抓到來源說的總數為止。每頁各自交給 onPage，不把原始回應留在記憶體。 */
const fetchPages = async <T>(name: string, query: string, root: string, pageSize: number, onPage: (items: T[]) => void): Promise<void> => {
  let received = 0;
  for (;;) {
    const label = `智慧財產局${name}（第 ${received + 1} 件起）`;
    const response = await fetchUpstream(`${API_URL}/${query}&top=${pageSize}&skip=${received}`, 'json', { headers: { 'User-Agent': OUTBOUND_USER_AGENT } });
    if (!response.ok) throw new Error(`${label}下載失敗：HTTP ${response.status}`);
    const body = JSON.parse(response.body.toString('utf8')) as Page<T>;
    const total = body['total-count'];
    if (body.status !== 'ok' || !Number.isInteger(total)) throw new Error(`${label}的回應看不懂：${body.status} ${body.message}`);
    if (total === 0) return;
    const items = body[root]?.patentcontent ?? [];
    if (items.length === 0) throw new Error(`${label}：來源說有 ${total} 件，收到 ${received} 件就沒了。`);
    received += items.length;
    onPage(items);
    if (received >= total) return;
  }
};

/** 公告日在這段期間的全部發明專利。一頁 1,000 件約 5 MB、3～5 秒。 */
export const fetchInventionPatents = (from: string, to: string, onPage: (patents: TipoPatent[]) => void): Promise<void> =>
  fetchPages(`發明專利 ${from}～${to}`, `PatentRights?${INVENTIONS}&publishbdate=${from}&publishedate=${to}`, 'tw-patent-rightsI', 1000, onPage);

/** 全部發明專利的讓與紀錄。一頁 5,000 件約 3 MB、5 秒。 */
export const fetchInventionPatentTransfers = (onPage: (transfers: TipoTransfer[]) => void): Promise<void> =>
  fetchPages('發明專利讓與紀錄', `PatentAlteration?${INVENTIONS}`, 'tw-patent-alteration', 5000, onPage);
