import { Router } from 'ultimate-express';
import { ingestMonthlySalary } from '@/domains/monthlySalary/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/monthly-salary',
  summary: '向主計總處抓取受僱員工每人每月薪資（各行業、性別）',
  description: 'data.gov.tw 9634、9663，1980 年起，每次都是整段歷史。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向主計總處抓取或解析失敗。' },
  },
});

router.post(
  '/monthly-salary',
  ingestHandler(ingestMonthlySalary, {
    takesForce: false,
    failed: 'Failed to fetch monthly salaries from DGBAS.',
    done: 'Ingested monthly salaries',
    unit: 'rows',
    logLabel: 'Monthly salary ingestion failed:',
  })
);

export default router;
