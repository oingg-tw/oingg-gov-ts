import AdmZip from 'adm-zip';
import prisma from '@/adapters/prisma/index';
import { parseRealEstateRelease, type RealEstateReleasePoints } from '@/domains/realEstateTransaction/parser';
import { fetchUpstream, isReplay } from '@/shared/bronze';
import { OUTBOUND_USER_AGENT } from '@/shared/config';
import { recordIngestionRun } from '@/shared/ingestionRun';
import { upsertRows } from '@/shared/upsertRows';

// 內政部「不動產成交案件實際資訊」（data.gov.tw/dataset/18703）。每月 1、11、21 日公布一批旬檔，下載頁只留最近 8 批；
// 每季的季檔從 101S1 留到現在，收的是同一季的旬檔。旬檔公布後約 10 天才進「前期」清單，這裡只抓清單上有的。
const SITE = 'https://plvr.land.moi.gov.tw';
export const EXPORT_DATASET = 'v_real_estate_sales'; // = export view 名；預售、租賃兩個 view 同一次匯入寫

// 第一次要載 59 季，一次載不完：滿 20 分鐘不再開始新的一批，剩的下次接著載（Cloud Run 一個請求最長 30 分鐘）。平常一次只有一兩批。
const MAX_RUN_MS = 20 * 60 * 1000;

interface Release {
  code: string; // 114S2 或 20261211
  publishedOn: string; // 這批（季檔是最後一個旬檔）公布的日子，YYYYMMDD
  url: string;
}

export interface IngestRealEstateResult {
  success: boolean;
  totalPoints: number;
  releases?: string[];
  remaining?: number;
  error?: string;
}

const get = async (path: string, ext: string) => {
  const response = await fetchUpstream(`${SITE}/${path}`, ext, { headers: { 'User-Agent': OUTBOUND_USER_AGENT } });
  if (!response.ok) throw new Error(`實價登錄下載失敗：HTTP ${response.status}（${path}）`);
  return response.body;
};

/** 季檔收到該季第三個月 21 日公布的旬檔為止：115S3 是買賣登記到 115-09-10 的，2026-09-21 公布。 */
const seasonEnd = (season: string): string => `${Number(season.slice(0, 3)) + 1911}${String(Number(season[4]) * 3).padStart(2, '0')}21`;

/** 網站現在列的全部批次，照公布的先後；同一天的旬檔排在季檔前面。 */
const listReleases = async (): Promise<Release[]> => {
  const seasons = [...(await get('DownloadSeason_ajax_list', 'html')).toString().matchAll(/value="(\d{3}S[1-4])"/g)].map((m) => m[1]!);
  const periods = [...(await get('DownloadHistory_ajax_list', 'html')).toString().matchAll(/downloadLast\('(\d{8})'\)/g)].map((m) => m[1]!);
  if (seasons.length === 0 || periods.length === 0) throw new Error('實價登錄的下載頁找不到季別或期別，網站可能改版了。');
  const releases = [
    ...[...new Set(periods)].map((code) => ({ code, publishedOn: code, url: `DownloadHistory?type=history&fileName=${code}` })),
    ...[...new Set(seasons)].map((code) => ({ code, publishedOn: seasonEnd(code), url: `DownloadSeason?season=${code}&type=zip&fileName=lvr_landcsv.zip` })),
  ];
  return releases.sort((a, b) => a.publishedOn.localeCompare(b.publishedOn));
};

const TABLES = [
  { model: 'RealEstateSale', list: 'sales' },
  { model: 'RealEstatePresale', list: 'presales' },
  { model: 'RealEstateRental', list: 'rentals' },
] as const;

const loadRelease = async ({ code, publishedOn, url }: Release, stored: string[]): Promise<number> => {
  const zip = new AdmZip(await get(url, 'zip'));
  const points: RealEstateReleasePoints = parseRealEstateRelease(
    code,
    zip.getEntries().map((entry) => ({ name: entry.entryName, csv: () => new TextDecoder().decode(entry.getData()) })) // 會去掉 BOM
  );
  // 季檔比它後面的旬檔晚進來時（一季一次），已經被後面旬檔更正過的案件不能再蓋回舊的
  const later = stored.filter((other) => /^\d{8}$/.test(other) && other > publishedOn);
  for (const { model, list } of TABLES) {
    let rows: { transactionNo: string }[] = points[list];
    if (later.length > 0) {
      const where = { releaseCode: { in: later } };
      const select = { transactionNo: true };
      const corrected = new Set(
        (model === 'RealEstateSale'
          ? await prisma.realEstateSale.findMany({ where, select })
          : model === 'RealEstatePresale'
            ? await prisma.realEstatePresale.findMany({ where, select })
            : await prisma.realEstateRental.findMany({ where, select })
        ).map((row) => row.transactionNo)
      );
      rows = rows.filter((row) => !corrected.has(row.transactionNo));
    }
    // 旬檔的案件又收進季檔時，值沒變就留著旬檔的公布日
    await upsertRows(model, ['transactionNo'], rows, 500, ['releaseCode']);
  }
  const counts = { saleCount: points.sales.length, presaleCount: points.presales.length, rentalCount: points.rentals.length };
  await prisma.realEstateRelease.upsert({ where: { releaseCode: code }, create: { releaseCode: code, ...counts }, update: counts });
  return counts.saleCount + counts.presaleCount + counts.rentalCount;
};

const isoDate = (yyyymmdd: string): Date => new Date(`${yyyymmdd.slice(0, 4)}-${yyyymmdd.slice(4, 6)}-${yyyymmdd.slice(6)}T00:00:00Z`);

export const ingestRealEstateTransaction = async (): Promise<IngestRealEstateResult> => {
  const startedAt = Date.now();
  const loaded: Release[] = [];
  let totalPoints = 0;
  try {
    const listed = await listReleases();
    const stored = (await prisma.realEstateRelease.findMany({ select: { releaseCode: true } })).map((row) => row.releaseCode);
    // 沒有新的一批時，重抓最新的旬檔：確認下載還通，網站事後換檔也跟得上
    const fresh = listed.filter(({ code }) => !stored.includes(code));
    const pending = isReplay() ? listed : fresh.length > 0 ? fresh : listed.filter(({ code }) => /^\d{8}$/.test(code)).slice(-1);
    for (const release of pending) {
      if (Date.now() - startedAt > MAX_RUN_MS) break;
      let rows: number;
      try {
        rows = await loadRelease(release, stored);
      } catch (error) {
        // 重跑時網站清單上的每一批都試，那次沒抓的批次銅層沒有檔
        if (isReplay() && error instanceof Error && error.message.includes('沒有存')) continue;
        throw error;
      }
      totalPoints += rows;
      loaded.push(release);
      stored.push(release.code);
      console.log(`[real-estate-transaction] ${release.code}：${rows} 筆，已用 ${Math.round((Date.now() - startedAt) / 1000)} 秒`);
    }
    if (totalPoints === 0) throw new Error('實價登錄：來源沒有任何資料列。');
    await recordIngestionRun({ dataset: EXPORT_DATASET, status: 'success', dataDate: isoDate(loaded.at(-1)!.publishedOn), rowCount: totalPoints });
    return { success: true, totalPoints, releases: loaded.map(({ code }) => code), remaining: isReplay() ? 0 : pending.length - loaded.length };
  } catch (error) {
    // 前面幾批已經寫進去也記在 real_estate_release，下次從失敗的那批接著載
    await recordIngestionRun({ dataset: EXPORT_DATASET, status: 'failed', dataDate: null, rowCount: 0 });
    return { success: false, totalPoints, error: error instanceof Error ? error.message : String(error) };
  }
};
