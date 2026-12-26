import { Router } from 'ultimate-express';
import { ingestMonthlyConsumerLoanBalance } from '@/domains/monthlyConsumerLoanBalance/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/monthly-consumer-loan-balance',
  summary: '向央行抓取消費者貸款及建築貸款餘額',
  description:
    'data.gov.tw 6549 的固定路徑 CSV，1988 起每月底購置住宅、修繕、汽車、信用卡循環等貸款和建築貸款的餘額與年增率，單次回傳整段歷史。各項加總跟小計對不上就報錯。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向央行抓取或解析失敗。' },
  },
});

router.post(
  '/monthly-consumer-loan-balance',
  ingestHandler(ingestMonthlyConsumerLoanBalance, {
    takesForce: false,
    failed: 'Failed to fetch consumer loan balances from CBC.',
    done: 'Ingested consumer loan balances',
    unit: 'rows',
    logLabel: 'Consumer loan balance ingestion failed:',
  })
);

export default router;
