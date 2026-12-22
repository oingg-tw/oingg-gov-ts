import { Router } from 'ultimate-express';
import { ingestBankPrepaymentPenalty } from '@/domains/bankPrepaymentPenalty/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/bank-prepayment-penalty',
  summary: '匯入銀行消費性貸款提前清償違約金收費標準（金管會銀行局）',
  description:
    'data.gov.tw 登記的銀行局開放資料集（11828）：各銀行房貸、車貸、信貸的提前清償違約金條件原文，不定期更新。銀行局網站擋 Cloud Run，所以讀的是隨映像部署的原檔（data/banking11828.csv），不連上游。檔案是整批現況，每次匯入整批刪除重建，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '匯入完成，回傳銀行家數。' },
    502: { description: '讀檔或解析失敗。' },
  },
});

router.post(
  '/bank-prepayment-penalty',
  ingestHandler(ingestBankPrepaymentPenalty, {
    takesForce: false,
    failed: 'Failed to read the bundled bank prepayment penalty file.',
    done: 'Rebuilt bank prepayment penalty terms',
    unit: 'banks',
    logLabel: 'Bank prepayment penalty ingestion failed:',
  })
);

export default router;
