import { Router } from 'ultimate-express';
import { ingestMonthlyCreditCardIssuerStatistic } from '@/domains/monthlyCreditCardIssuerStatistic/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/monthly-credit-card-issuer-statistic',
  summary: '抓取每家發卡機構的卡數、簽帳、循環信用（銀行局）',
  description: 'data.gov.tw 45209，2015 年起，每次都是整段歷史。正式環境讀銅層裡本機抓好的檔。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向銀行局抓取或解析失敗。' },
  },
});

router.post(
  '/monthly-credit-card-issuer-statistic',
  ingestHandler(ingestMonthlyCreditCardIssuerStatistic, {
    takesForce: false,
    failed: 'Failed to fetch credit card issuer statistics from the Banking Bureau.',
    done: 'Ingested credit card issuer statistics',
    unit: 'rows',
    logLabel: 'Credit card issuer statistic ingestion failed:',
  })
);

export default router;
