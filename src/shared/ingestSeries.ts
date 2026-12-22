import type { Prisma } from '@prisma/client';
import { latestDate, recordIngestionRun } from '@/shared/ingestionRun';
import { upsertRows } from '@/shared/upsertRows';

export interface IngestSeriesResult {
  success: boolean;
  totalPoints: number;
  error?: string;
}

interface LoadedSeries {
  tables: { model: Prisma.ModelName; keys: string[]; rows: object[] }[]; // 第一張是 dataset 自己的表，ingestion_runs 的筆數記它
  dates: Date[]; // 第一張表每列的日期，取最新的當 data_date
  sourceLastModified: Date | null;
}

// 每次抓到整段歷史的來源共用：抓取＋解析（load）、同鍵覆寫、記 ingestion_runs。沒有 force。
export const ingestSeries = async (dataset: string, load: () => Promise<LoadedSeries>): Promise<IngestSeriesResult> => {
  let loaded: LoadedSeries;
  try {
    loaded = await load();
    if (loaded.tables.some((t) => t.rows.length === 0)) throw new Error(`${dataset}：來源沒有任何資料列。`);
  } catch (error) {
    await recordIngestionRun({ dataset, status: 'failed', dataDate: null, rowCount: 0 });
    return { success: false, totalPoints: 0, error: error instanceof Error ? error.message : String(error) };
  }

  for (const { model, keys, rows } of loaded.tables) await upsertRows(model, keys, rows);
  await recordIngestionRun({
    dataset,
    status: 'success',
    dataDate: latestDate(loaded.dates),
    rowCount: loaded.tables[0]!.rows.length,
    sourceLastModified: loaded.sourceLastModified,
  });
  return { success: true, totalPoints: loaded.tables.reduce((n, t) => n + t.rows.length, 0) };
};
