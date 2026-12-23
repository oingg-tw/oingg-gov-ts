import { Router } from 'ultimate-express';
import { ingestMonthlyFiveMajorBankNewLoan } from '@/domains/monthlyFiveMajorBankNewLoan/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/monthly-five-major-bank-new-loan',
  summary: '向央行抓取五大銀行新承做放款的金額和利率',
  description: 'data.gov.tw 6551 的固定路徑 CSV，1997-01 起購屋、資本支出、週轉金、消費性貸款和合計，單次回傳整段歷史。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向央行抓取或解析失敗。' },
  },
});

router.post(
  '/monthly-five-major-bank-new-loan',
  ingestHandler(ingestMonthlyFiveMajorBankNewLoan, {
    takesForce: false,
    failed: 'Failed to fetch new loans of the five major banks from CBC.',
    done: 'Ingested new loans of the five major banks',
    unit: 'rows',
    logLabel: 'Five major bank new loan ingestion failed:',
  })
);

export default router;
