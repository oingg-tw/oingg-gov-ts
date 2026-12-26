import { Router } from 'ultimate-express';
import { ingestRealEstateTransaction } from '@/domains/realEstateTransaction/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/real-estate-transaction',
  summary: '向內政部抓取實價登錄（買賣、預售、租賃）',
  description: 'data.gov.tw 18703。只抓 real_estate_release 還沒有的批次（季檔和旬檔），一次最多跑 20 分鐘，剩的下次接著抓（回應的 remaining）；都抓過了就重抓最新的旬檔。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數、這次載的批次和還剩幾批。' },
    502: { description: '向內政部抓取或解析失敗。' },
  },
});

router.post(
  '/real-estate-transaction',
  ingestHandler(ingestRealEstateTransaction, {
    takesForce: false,
    failed: 'Failed to fetch real estate transactions from the Ministry of the Interior.',
    done: 'Ingested real estate transactions',
    unit: 'rows',
    logLabel: 'Real estate transaction ingestion failed:',
  })
);

export default router;
