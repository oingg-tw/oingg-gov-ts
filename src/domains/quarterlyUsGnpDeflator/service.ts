import prisma from '@/adapters/prisma/index';
import { fetchNipaQuarterlyTable } from '@/adapters/bea/client';
import { FIRST_YEAR, NIPA_TABLE_LIST_ID, parseQuarterlyUsGnpDeflator } from '@/domains/quarterlyUsGnpDeflator/parser';
import type { QuarterlyUsGnpDeflatorPoint } from '@/domains/quarterlyUsGnpDeflator/types';
import { latestDate, quarterStart, recordIngestionRun, type RunStatus } from '@/shared/ingestionRun';

export const EXPORT_DATASET = 'v_quarterly_us_gnp_deflators'; // = export view 名（詞彙表：鍵跟著 view 改名）

export interface IngestQuarterlyUsGnpDeflatorResult {
  success: boolean;
  totalPoints: number;
  error?: string;
}

// BEA 的 iTable 回應沒有 Last-Modified，source_last_modified 記 null（照合規對照表，版本號退用 data_date）。
const recordRun = (status: RunStatus, points: QuarterlyUsGnpDeflatorPoint[]) =>
  recordIngestionRun({ dataset: EXPORT_DATASET, status, dataDate: latestDate(points.map((p) => quarterStart(p.year, p.quarter))), rowCount: points.length, sourceLastModified: null });

// 跟其他 CBC/DGBAS domain 不同，這裡**每次都整批刪除重建**、沒有 force 開關：BEA 每季發布後接下來兩個
// 月還會各修正一次（advance → second → third estimate），連同歷史年度修正，每次都是整張表重發。
// 這個序列只有 300 多筆，每天重建一次（週日不跑）的成本可忽略，比「skipDuplicates 永遠留著第一次抓到的
// advance 值」正確——它是 O-Score 的除數，用舊值會讓下游安靜地算錯。
export const ingestQuarterlyUsGnpDeflator = async (): Promise<IngestQuarterlyUsGnpDeflatorResult> => {
  let json: string;
  try {
    json = await fetchNipaQuarterlyTable(NIPA_TABLE_LIST_ID, FIRST_YEAR);
  } catch (error) {
    await recordRun('failed', []);
    return { success: false, totalPoints: 0, error: error instanceof Error ? error.message : String(error) };
  }

  let points: QuarterlyUsGnpDeflatorPoint[];
  try {
    points = parseQuarterlyUsGnpDeflator(json);
  } catch (error) {
    await recordRun('failed', []);
    return { success: false, totalPoints: 0, error: error instanceof Error ? error.message : String(error) };
  }

  await prisma.$transaction([prisma.quarterlyUsGnpDeflator.deleteMany({}), prisma.quarterlyUsGnpDeflator.createMany({ data: points })], { timeout: 30000 });

  await recordRun('success', points);
  return { success: true, totalPoints: points.length };
};
