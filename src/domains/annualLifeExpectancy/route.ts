import { Router } from 'ultimate-express';
import { ingestAnnualLifeExpectancy } from '@/domains/annualLifeExpectancy/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/annual-life-expectancy',
  summary: '向內政部抓取各年齡平均餘命',
  description:
    'data.gov.tw 14250 備註寫的查詢網址，1970 年起，單次回傳整段歷史。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向內政部抓取或解析失敗。' },
  },
});

router.post(
  '/annual-life-expectancy',
  ingestHandler(ingestAnnualLifeExpectancy, {
    takesForce: false,
    failed: 'Failed to fetch life expectancies from the Ministry of the Interior.',
    done: 'Ingested life expectancies',
    unit: 'rows',
    logLabel: 'Life expectancy ingestion failed:',
  })
);

export default router;
