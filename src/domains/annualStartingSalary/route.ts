import { Router } from 'ultimate-express';
import { ingestAnnualStartingSalary } from '@/domains/annualStartingSalary/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/annual-starting-salary',
  summary: '向勞動部抓取初任人員薪資',
  description: 'data.gov.tw 6647，來源只留最新一年，各年累積。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向勞動部抓取或解析失敗。' },
  },
});

router.post(
  '/annual-starting-salary',
  ingestHandler(ingestAnnualStartingSalary, {
    takesForce: false,
    failed: 'Failed to fetch starting salaries from the Ministry of Labor.',
    done: 'Ingested starting salaries',
    unit: 'rows',
    logLabel: 'Starting salary ingestion failed:',
  })
);

export default router;
