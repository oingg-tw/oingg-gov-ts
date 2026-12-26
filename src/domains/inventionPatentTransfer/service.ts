import { fetchInventionPatentTransfers } from '@/adapters/tipo/client';
import { parseInventionPatentTransfers, type InventionPatentTransferPoint } from '@/domains/inventionPatentTransfer/parser';
import { ingestSeries } from '@/shared/ingestSeries';

// 發明專利的讓與紀錄（AI 選股實驗室 2026-12-26 要的）：v_invention_patents 的申請人會換成現在的權利人，靠這份還原公告當時是誰。
// 舊專利隨時會有新的讓與，來源又沒有日期，所以每次整份抓（約 16 頁）。
export const EXPORT_DATASET = 'v_invention_patent_transfers'; // = export view 名

export const ingestInventionPatentTransfer = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const transfers = new Map<string, InventionPatentTransferPoint>(); // 抓到一半來源多了一件，換頁會重疊
    await fetchInventionPatentTransfers((page) => {
      for (const t of parseInventionPatentTransfers(page)) transfers.set(`${t.applicationNo}|${t.transferSequence}`, t);
    });
    return {
      tables: [{ model: 'InventionPatentTransfer', keys: ['applicationNo', 'transferSequence'], rows: [...transfers.values()] }],
      dates: [new Date()], // 來源沒有日期，記抓的這一天
      sourceLastModified: null,
    };
  });
