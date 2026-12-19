import prisma from '@/adapters/prisma/index';
import { logWriteFailure } from '@/shared/bronze';

export type RunStatus = 'success' | 'failed';

// 每次匯入（成功或失敗）都記一筆 export.ingestion_runs，約定見 schema.prisma 的 IngestionRun。
// 寫不進去不讓匯入失敗（資料已經寫好，回 5xx 只會讓排程重打上游），但這一列存著這次的 raw_objects，
// 少了它這次就不能從銅層重跑，所以記成銅層寫入失敗、接 bronze_write_failures 告警。revision、raw_objects 由 adapters/prisma 統一補上。
export const recordIngestionRun = async (data: {
  dataset: string;
  status: RunStatus;
  dataDate: Date | null; // 資料新到哪一天，不是執行日；失敗沒抓到資料就是 null
  rowCount: number;
  sourceLastModified?: Date | null;
}): Promise<void> => {
  try {
    await prisma.ingestionRun.create({ data });
  } catch (error) {
    logWriteFailure(data.dataset, 'export.ingestion_runs', error instanceof Error ? error.message : String(error));
  }
};

// 算 dataDate 用：月、季資料取最新一期的第一天（UTC），日期資料取最大的那天，沒有資料是 null。
export const latestDate = (dates: (Date | null)[]): Date | null =>
  dates.reduce<Date | null>((acc, d) => (d && (!acc || d > acc) ? d : acc), null);
export const monthStart = (year: number, month: number): Date => new Date(Date.UTC(year, month - 1, 1));
export const quarterStart = (year: number, quarter: number): Date => new Date(Date.UTC(year, (quarter - 1) * 3, 1));
