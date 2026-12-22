import prisma from '@/adapters/prisma/index';
import { fetchBusinessCycleReferenceDatesCsv } from '@/adapters/ndc/client';
import { parseBusinessCycleReferenceDates } from '@/domains/businessCycleReferenceDate/parser';
import type { BusinessCycleReferenceDatePoint } from '@/domains/businessCycleReferenceDate/types';
import { applySupplements, type SupplementedPoint } from '@/domains/businessCycleReferenceDate/supplements';
import { latestDate, recordIngestionRun, type RunStatus } from '@/shared/ingestionRun';

export const EXPORT_DATASET = 'v_business_cycle_reference_dates'; // = export view 名（詞彙表：鍵跟著 view 改名）

export interface IngestBusinessCycleReferenceDateResult {
  success: boolean;
  totalPoints: number;
  error?: string;
}

// dataDate 取所有已認定轉折點（谷底1/高峰/谷底2）裡最新的那個月——那才是這份資料「新鮮到哪裡」。
const recordRun = (status: RunStatus, points: BusinessCycleReferenceDatePoint[]) =>
  recordIngestionRun({ dataset: EXPORT_DATASET, status, dataDate: latestDate(points.flatMap((p) => [p.troughStart, p.peak, p.troughEnd])), rowCount: points.length });

// 整批刪除重建，沒有 force 開關：最新一次循環的高峰／谷底會在國發會認定後才補上，既有列會被「更新」
// 而不只是新增，skipDuplicates 那套接不住。只有十幾列。
export const ingestBusinessCycleReferenceDate = async (): Promise<IngestBusinessCycleReferenceDateResult> => {
  let points: SupplementedPoint[];
  try {
    // 先照資料集原樣解析，再用國發會原始公告補資料集留空的欄位（見 supplements.ts）。
    points = applySupplements(parseBusinessCycleReferenceDates(await fetchBusinessCycleReferenceDatesCsv()));
  } catch (error) {
    await recordRun('failed', []);
    return { success: false, totalPoints: 0, error: error instanceof Error ? error.message : String(error) };
  }

  await prisma.$transaction(
    async (tx) => {
      // 只換來源還有的那幾次循環：來源哪天拿掉早期的，已經有的要留著
      await tx.businessCycleReferenceDate.deleteMany({ where: { cycleNo: { gte: Math.min(...points.map((p) => p.cycleNo)) } } });
      await tx.businessCycleReferenceDate.createMany({ data: points });
    },
    { timeout: 30000 }
  );

  await recordRun('success', points);
  return { success: true, totalPoints: points.length };
};
