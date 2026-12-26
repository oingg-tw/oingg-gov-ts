import { Router } from 'ultimate-express';
import { ingestMonthlyDomesticBankOverdueLoan } from '@/domains/monthlyDomesticBankOverdueLoan/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/monthly-domestic-bank-overdue-loan',
  summary: '向央行抓取本國銀行合計的逾放比率',
  description: 'data.gov.tw 13659，2016 年起，每次都是整段歷史。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向央行抓取或解析失敗。' },
  },
});

router.post(
  '/monthly-domestic-bank-overdue-loan',
  ingestHandler(ingestMonthlyDomesticBankOverdueLoan, {
    takesForce: false,
    failed: 'Failed to fetch domestic bank overdue loans from the central bank.',
    done: 'Ingested domestic bank overdue loans',
    unit: 'rows',
    logLabel: 'Domestic bank overdue loan ingestion failed:',
  })
);

export default router;
