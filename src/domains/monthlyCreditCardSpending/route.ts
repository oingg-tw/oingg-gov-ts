import { Router } from 'ultimate-express';
import { ingestMonthlyCreditCardSpending } from '@/domains/monthlyCreditCardSpending/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/monthly-credit-card-spending',
  summary: '向聯合信用卡處理中心抓取信用卡消費金額',
  description:
    'data.gov.tw 38321（依年齡）、38316（依年收入）、62945（網路購物）的固定路徑 CSV，2014-01 起每月各產業的筆數和金額，單次回傳整段歷史。依年齡和依年收入的合計不同就報錯。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向聯合信用卡處理中心抓取或解析失敗。' },
  },
});

router.post(
  '/monthly-credit-card-spending',
  ingestHandler(ingestMonthlyCreditCardSpending, {
    takesForce: false,
    failed: 'Failed to fetch credit card spending from NCCC.',
    done: 'Ingested credit card spending',
    unit: 'rows',
    logLabel: 'Credit card spending ingestion failed:',
  })
);

export default router;
