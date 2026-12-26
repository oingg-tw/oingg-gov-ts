import { Router } from 'ultimate-express';
import { ingestAnnualOccupationSalary } from '@/domains/annualOccupationSalary/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/annual-occupation-salary',
  summary: '向勞動部抓取各職業的薪資',
  description: 'data.gov.tw 6648、41685～41700，來源只留最新一年；2003 年起的歷史讀 data/history/。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向勞動部抓取或解析失敗。' },
  },
});

router.post(
  '/annual-occupation-salary',
  ingestHandler(ingestAnnualOccupationSalary, {
    takesForce: false,
    failed: 'Failed to fetch occupation salaries from the Ministry of Labor.',
    done: 'Ingested occupation salaries',
    unit: 'rows',
    logLabel: 'Occupation salary ingestion failed:',
  })
);

export default router;
