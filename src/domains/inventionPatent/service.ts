import prisma from '@/adapters/prisma/index';
import { fetchInventionPatents } from '@/adapters/tipo/client';
import { parseInventionPatents, type InventionPatentPoint } from '@/domains/inventionPatent/parser';
import { ingestSeries } from '@/shared/ingestSeries';

// 核准公告的發明專利（使用者 2026-12-26 決定收，給選股研究用）。每次抓上個月和這個月公告的；資料庫裡還沒補到 1973 年的話，
// 再從最舊那年往回補，補完就只剩最新的。消滅、讓與這些狀態之後會一直變，來源又沒給登錄日，不收；要用看銅層。
export const EXPORT_DATASET = 'v_invention_patents'; // = export view 名
const FIRST_YEAR = 1973; // 來源最早的公告年
// 回補滿這麼久就不再開始下一年，全部補完約 2 小時。回補期間由整組觸發（ingestGroupHandler）會先收到失敗：fetch 300 秒沒回應就斷，
// 但匯入照樣跑完，20 分鐘後重試時會看到它成功了、跳過。補完以後一次只抓兩個月，約 1 分鐘。
const BACKFILL_MS = 10 * 60 * 1000;

const ymd = (date: Date): string => date.toISOString().slice(0, 10).replaceAll('-', '/');

export const ingestInventionPatent = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const patents = new Map<string, InventionPatentPoint>(); // 兩段期間可能重疊，同一件留一筆
    const load = (from: string, to: string) =>
      fetchInventionPatents(from, to, (page) => {
        for (const p of parseInventionPatents(page)) {
          const seen = patents.get(p.publicationNo);
          if (seen && seen.applicationNo !== p.applicationNo) throw new Error(`公告號 ${p.publicationNo} 有兩個申請案：${seen.applicationNo}、${p.applicationNo}`);
          patents.set(p.publicationNo, p);
        }
      });

    const now = new Date();
    // 到月底而不是到今天：網址同一個月都一樣，銅層才能重跑
    await load(ymd(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1))), ymd(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0))));
    const { _min: oldest } = await prisma.inventionPatent.aggregate({ _min: { announcementDate: true } });
    // 最舊那年重抓一次：上次可能寫到一半失敗
    let year = oldest.announcementDate?.getUTCFullYear() ?? now.getUTCFullYear();
    const backfillUntil = Date.now() + BACKFILL_MS;
    if (year > FIRST_YEAR) for (; year >= FIRST_YEAR && Date.now() < backfillUntil; year--) await load(`${year}/01/01`, `${year}/12/31`);

    const rows = [...patents.values()];
    return {
      tables: [{ model: 'InventionPatent', keys: ['publicationNo'], rows }],
      dates: rows.map((p) => p.announcementDate),
      sourceLastModified: null,
    };
  });
