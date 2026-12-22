import { Router } from 'ultimate-express';
import { ingestMonthlyExportOrder } from '@/domains/monthlyExportOrder/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/monthly-export-order',
  summary: '向經濟部統計處抓取外銷訂單金額',
  description: 'data.gov.tw 6845 的固定路徑 CSV，1984-01 起每月的美元與新台幣金額，單次回傳整段歷史。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向經濟部抓取或解析失敗。' },
  },
});

router.post(
  '/monthly-export-order',
  ingestHandler(ingestMonthlyExportOrder, {
    takesForce: false,
    failed: 'Failed to fetch export orders from MOEA.',
    done: 'Ingested export orders',
    unit: 'months',
    logLabel: 'Export order ingestion failed:',
  })
);

export default router;
