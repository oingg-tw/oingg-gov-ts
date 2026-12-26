import { Router } from 'ultimate-express';
import { ingestMonthlyFundExpense } from '@/domains/monthlyFundExpense/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/monthly-fund-expense',
  summary: '向投信投顧公會抓取境內基金每月各項費用',
  description:
    'data.gov.tw 46443，只有最新一個月。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向投信投顧公會抓取或解析失敗。' },
  },
});

router.post(
  '/monthly-fund-expense',
  ingestHandler(ingestMonthlyFundExpense, {
    takesForce: false,
    failed: 'Failed to fetch fund expenses from SITCA.',
    done: 'Ingested fund expenses',
    unit: 'rows',
    logLabel: 'Fund expense ingestion failed:',
  })
);

export default router;
