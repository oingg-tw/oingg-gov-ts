import { Router } from 'ultimate-express';
import { ingestMonthlyLoanBalance } from '@/domains/monthlyLoanBalance/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/monthly-loan-balance',
  summary: '向聯徵中心抓取貸款餘額、金額分布、建築貸款、信用卡利率和逾放比',
  description:
    'data.gov.tw 登記的 18 個 CSV，每個都是整段歷史，一次寫六張表。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向聯徵中心抓取或解析失敗。' },
  },
});

router.post(
  '/monthly-loan-balance',
  ingestHandler(ingestMonthlyLoanBalance, {
    takesForce: false,
    failed: 'Failed to fetch loan balances from JCIC.',
    done: 'Ingested loan balances',
    unit: 'rows',
    logLabel: 'Loan balance ingestion failed:',
  })
);

export default router;
