import { Router } from 'ultimate-express';
import { ingestCreditCardIssuerTerm } from '@/domains/creditCardIssuerTerm/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/credit-card-issuer-term',
  summary: '抓取每家發卡機構的循環利率和收費（銀行局）',
  description: 'data.gov.tw 11711～11714，來源只放最新一版，各版累積。正式環境讀銅層裡本機抓好的檔。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向銀行局抓取或解析失敗。' },
  },
});

router.post(
  '/credit-card-issuer-term',
  ingestHandler(ingestCreditCardIssuerTerm, {
    takesForce: false,
    failed: 'Failed to fetch credit card terms from the Banking Bureau.',
    done: 'Ingested credit card terms',
    unit: 'rows',
    logLabel: 'Credit card term ingestion failed:',
  })
);

export default router;
