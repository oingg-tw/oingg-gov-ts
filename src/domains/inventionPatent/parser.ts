import type { TipoPatent } from '@/adapters/tipo/client';
import { parseYmdDate } from '@/shared/parseSourceValue';

export interface InventionPatentPoint {
  applicationNo: string;
  publicationNo: string;
  patentNo: string | null;
  patentTitle: string | null;
  applicantNames: (string | null)[];
  applicantCountryCodes: (string | null)[];
  ipcCodes: string[];
  applicationDate: Date;
  earlyPublicationDate: Date | null;
  announcementDate: Date;
  certificateDate: Date | null;
}

// 來源沒有標自然人還是機構，只能看名稱。認不出是機構的一律當個人：寧可少留幾個機構名稱，也不把個人姓名存進來。
// 只有一個字的字尾要前面還有四個字才算，不然「陳德行」這種人名會被當成商行。
const ORGANIZATION =
  /公司|大學|學院|學校|法人|基金會|協會|學會|公會|農會|研究|實驗室|醫院|政府|委員會|中心|企業|事業|工業|工廠|集團|商行|實業|科技|機構|組織|.{4}[部局署院廠所會社行館處校]$/;
const INDIVIDUAL = '個人';

/** 機構留原文，自然人和認不出來的寫「個人」。 */
export const organizationName = (raw: string | null): string | null => {
  const name = raw?.trim();
  if (!name) return null;
  return ORGANIZATION.test(name) ? name : INDIVIDUAL;
};

const inOrder = <T extends { '-sequence': number }>(items: T[] | null | undefined): T[] => [...(items ?? [])].sort((a, b) => a['-sequence'] - b['-sequence']);

/** 一件專利一列。發明人、代理人、地址不收；申請人是自然人的只寫「個人」（AI 選股實驗室 2026-12-26 的需求）。 */
export const parseInventionPatents = (patents: TipoPatent[]): InventionPatentPoint[] =>
  patents.map((patent) => {
    const publication = patent['publication-reference'];
    const application = patent['application-reference'];
    if (!publication['publish-no'] || !application['appl-no']) throw new Error(`智慧財產局專利沒有公告號或申請案號：${publication['publish-no']} ${application['appl-no']}`);
    const label = `智慧財產局專利 ${publication['publish-no']}`;
    const date = (raw: string | null, field: string) => parseYmdDate((raw ?? '').replaceAll('/', ''), `${label} ${field}`);
    const applicationDate = date(application['appl-date'], '申請日');
    const announcementDate = date(publication['publish-date'], '公告日');
    if (!applicationDate || !announcementDate) throw new Error(`${label}：來源沒有申請日或公告日。`);
    const applicants = inOrder(patent.parties.applicants);
    return {
      applicationNo: String(application['appl-no']),
      publicationNo: String(publication['publish-no']),
      patentNo: patent['patent-right']['patent-no'],
      patentTitle: patent['patent-title']['patent-name-chinese']?.trim() || null,
      applicantNames: applicants.map((a) => organizationName(a['chinese-name'])),
      applicantCountryCodes: applicants.map((a) => a['english-country']),
      ipcCodes: inOrder(patent['classification-ipc']).map((c) => c['ipc-full']),
      applicationDate,
      earlyPublicationDate: date(publication['notice-date'], '公開日'),
      announcementDate,
      certificateDate: date(patent['patent-right']['licence-date'], '發證日'),
    };
  });
