import { Router } from 'ultimate-express';
import { ingestQuarterlyDepositLoanRate } from '@/domains/quarterlyDepositLoanRate/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/quarterly-deposit-loan-rate',
  summary: '向央行抓取存放款加權平均利率',
  description: 'data.gov.tw 6550，1997 年起，每次都是整段歷史。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向央行抓取或解析失敗。' },
  },
});

router.post(
  '/quarterly-deposit-loan-rate',
  ingestHandler(ingestQuarterlyDepositLoanRate, {
    takesForce: false,
    failed: 'Failed to fetch deposit and loan rates from the central bank.',
    done: 'Ingested deposit and loan rates',
    unit: 'rows',
    logLabel: 'Deposit and loan rate ingestion failed:',
  })
);

export default router;
