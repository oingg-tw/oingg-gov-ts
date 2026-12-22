import prisma from '@/adapters/prisma/index';
import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { parseBankPrepaymentPenalty } from '@/domains/bankPrepaymentPenalty/parser';
import type { BankPrepaymentPenaltyPoint } from '@/domains/bankPrepaymentPenalty/types';
import { latestDate, recordIngestionRun } from '@/shared/ingestionRun';

// data.gov.tw 資料集 11828，固定網址 CSV，不定期更新（2026-12-22 抓到的是 2025-09-30 版）。
const PREPAYMENT_PENALTY_CSV_URL = 'https://www.banking.gov.tw/webdowndoc?file=/stat/itopendata/banking11828.csv';
export const EXPORT_DATASET = 'v_bank_prepayment_penalties'; // = export view 名

export interface IngestBankPrepaymentPenaltyResult {
  success: boolean;
  totalPoints: number;
  error?: string;
}

// 檔案是整批的現況（37 家），每次整批刪除重建，沒有 force。
export const ingestBankPrepaymentPenalty = async (): Promise<IngestBankPrepaymentPenaltyResult> => {
  let sourceLastModified: Date | null = null;
  let points: BankPrepaymentPenaltyPoint[];
  try {
    const file = await fetchOpenDataCsv(PREPAYMENT_PENALTY_CSV_URL);
    sourceLastModified = file.lastModified;
    points = parseBankPrepaymentPenalty(file.content);
  } catch (error) {
    await recordIngestionRun({ dataset: EXPORT_DATASET, status: 'failed', dataDate: null, rowCount: 0, sourceLastModified });
    return { success: false, totalPoints: 0, error: error instanceof Error ? error.message : String(error) };
  }

  await prisma.$transaction([prisma.bankPrepaymentPenalty.deleteMany({}), prisma.bankPrepaymentPenalty.createMany({ data: points })], { timeout: 30000 });

  await recordIngestionRun({ dataset: EXPORT_DATASET, status: 'success', dataDate: latestDate(points.map((p) => p.dataDate)), rowCount: points.length, sourceLastModified });
  return { success: true, totalPoints: points.length };
};
