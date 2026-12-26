import { Router } from 'ultimate-express';
import { ingestMonthlyBankAssetQuality } from '@/domains/monthlyBankAssetQuality/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/monthly-bank-asset-quality',
  summary: '抓取每家本國銀行的存放款和逾期放款（銀行局）',
  description: 'data.gov.tw 10525，來源只留最新一個月；2005 年起的歷史讀 data/history/。正式環境讀銅層裡本機抓好的檔。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向銀行局抓取或解析失敗。' },
  },
});

router.post(
  '/monthly-bank-asset-quality',
  ingestHandler(ingestMonthlyBankAssetQuality, {
    takesForce: false,
    failed: 'Failed to fetch bank asset quality from the Banking Bureau.',
    done: 'Ingested bank asset quality',
    unit: 'rows',
    logLabel: 'Bank asset quality ingestion failed:',
  })
);

export default router;
