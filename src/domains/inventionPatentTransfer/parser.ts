import type { TipoTransfer } from '@/adapters/tipo/client';
import { organizationName } from '@/domains/inventionPatent/parser';

export interface InventionPatentTransferPoint {
  applicationNo: string;
  transferSequence: number;
  transferorNames: (string | null)[];
  transfereeNames: (string | null)[];
}

/** 一件專利的一次讓與一列，照先後。自然人寫「個人」，來源沒寫名稱的是 null。 */
export const parseInventionPatentTransfers = (patents: TipoTransfer[]): InventionPatentTransferPoint[] =>
  patents.flatMap((patent) => {
    const applicationNo = patent['appl-no'];
    if (!applicationNo || !patent.alteration?.length) throw new Error(`智慧財產局讓與紀錄沒有申請案號或內容：${applicationNo}`);
    return patent.alteration.map((transfer) => ({
      applicationNo: String(applicationNo),
      transferSequence: transfer['-sequence'],
      transferorNames: (transfer['alteration-id1s'] ?? []).map((x) => organizationName(x['alteration-name1'])),
      transfereeNames: (transfer['alteration-id2s'] ?? []).map((x) => organizationName(x['alteration-name2'])),
    }));
  });
