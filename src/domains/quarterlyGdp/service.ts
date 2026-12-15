import prisma from '@/adapters/prisma/index';
import { upsertRows } from '@/shared/upsertRows';
import { fetchDgbasXml } from '@/adapters/dgbas/client';
import { parseQuarterlyGdp } from '@/domains/quarterlyGdp/parser';
import type { QuarterlyGdpPoint } from '@/domains/quarterlyGdp/types';
import { latestDate, quarterStart, recordIngestionRun, type RunStatus } from '@/shared/ingestionRun';

const GDP_XML_URL = 'https://ws.dgbas.gov.tw/001/Upload/461/relfile/11525/230514/na8102a7q.xml';
export const EXPORT_DATASET = 'v_quarterly_gdps'; // = export view 名（詞彙表：鍵跟著 view 改名）

export interface IngestQuarterlyGdpResult {
  success: boolean;
  totalPoints: number;
  fetched: number;
  skipped: number;
  error?: string;
}

const recordRun = (status: RunStatus, points: QuarterlyGdpPoint[]) =>
  recordIngestionRun({ dataset: EXPORT_DATASET, status, dataDate: latestDate(points.map((p) => quarterStart(p.year, p.quarter))), rowCount: points.length });

// 一次約 2,200 筆。force 時整批刪除重建（一次 DELETE + 一次 INSERT），不 force 時同鍵覆寫
// （shared/upsertRows.ts）：主計總處修正前幾季時會進來。
export const ingestQuarterlyGdp = async (force = false): Promise<IngestQuarterlyGdpResult> => {
  let xml: string;
  try {
    xml = await fetchDgbasXml(GDP_XML_URL);
  } catch (error) {
    await recordRun('failed', []);
    return { success: false, totalPoints: 0, fetched: 0, skipped: 0, error: error instanceof Error ? error.message : String(error) };
  }

  let points: QuarterlyGdpPoint[];
  try {
    points = parseQuarterlyGdp(xml);
  } catch (error) {
    await recordRun('failed', []);
    return { success: false, totalPoints: 0, fetched: 0, skipped: 0, error: error instanceof Error ? error.message : String(error) };
  }

  const data = points.map((p) => ({
    year: p.year,
    quarter: p.quarter,
    category: p.category,
    contributionPoints: p.contributionPoints,
    yoyChangePercent: p.yoyChangePercent,
  }));

  let fetched: number;
  let skipped: number;
  if (force) {
    await prisma.$transaction([prisma.quarterlyGdp.deleteMany({}), prisma.quarterlyGdp.createMany({ data })], { timeout: 30000 });
    fetched = points.length;
    skipped = 0;
  } else {
    const { inserted, updated } = await upsertRows('QuarterlyGdp', ['year', 'quarter', 'category'], data);
    fetched = inserted + updated;
    skipped = points.length - fetched;
  }

  await recordRun('success', points);
  return { success: true, totalPoints: points.length, fetched, skipped };
};
