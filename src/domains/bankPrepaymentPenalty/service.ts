import { readFile } from 'node:fs/promises';
import prisma from '@/adapters/prisma/index';
import { parseBankPrepaymentPenalty } from '@/domains/bankPrepaymentPenalty/parser';
import type { BankPrepaymentPenaltyPoint } from '@/domains/bankPrepaymentPenalty/types';
import { latestDate, recordIngestionRun } from '@/shared/ingestionRun';

// data.gov.tw 資料集 11828，不定期更新。唯一不向來源抓的一支：銀行局網站對 Cloud Run（新加坡）回 403，所以原檔放在 repo、隨映像部署，
// 出處和換新版的做法見 data/README.md。路徑相對於工作目錄（本機是 repo 根目錄，映像是 /app）。
const PREPAYMENT_PENALTY_CSV_FILE = 'data/banking11828.csv';
export const EXPORT_DATASET = 'v_bank_prepayment_penalties'; // = export view 名

export interface IngestBankPrepaymentPenaltyResult {
  success: boolean;
  totalPoints: number;
  error?: string;
}

// 檔案是整批的現況（37 家），每次整批刪除重建，沒有 force。
export const ingestBankPrepaymentPenalty = async (): Promise<IngestBankPrepaymentPenaltyResult> => {
  let points: BankPrepaymentPenaltyPoint[];
  try {
    points = parseBankPrepaymentPenalty((await readFile(PREPAYMENT_PENALTY_CSV_FILE, 'utf8')).replace(/^\uFEFF/, ''));
  } catch (error) {
    await recordIngestionRun({ dataset: EXPORT_DATASET, status: 'failed', dataDate: null, rowCount: 0 });
    return { success: false, totalPoints: 0, error: error instanceof Error ? error.message : String(error) };
  }

  await prisma.$transaction([prisma.bankPrepaymentPenalty.deleteMany({}), prisma.bankPrepaymentPenalty.createMany({ data: points })], { timeout: 30000 });

  await recordIngestionRun({ dataset: EXPORT_DATASET, status: 'success', dataDate: latestDate(points.map((p) => p.dataDate)), rowCount: points.length });
  return { success: true, totalPoints: points.length };
};
