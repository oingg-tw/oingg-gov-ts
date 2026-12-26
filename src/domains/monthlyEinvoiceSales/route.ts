import { Router } from 'ultimate-express';
import { ingestMonthlyEinvoiceSales } from '@/domains/monthlyEinvoiceSales/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/monthly-einvoice-sales',
  summary: '向財政部抓取電子發票消費（按縣市和行業）',
  description:
    'data.gov.tw 24826 的固定路徑 CSV，2023-01 起每月、22 縣市、各行業、有沒有用載具的發票張數和金額，單次回傳整段歷史。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向財政部抓取或解析失敗。' },
  },
});

router.post(
  '/monthly-einvoice-sales',
  ingestHandler(ingestMonthlyEinvoiceSales, {
    takesForce: false,
    failed: 'Failed to fetch e-invoice sales from the Ministry of Finance.',
    done: 'Ingested e-invoice sales',
    unit: 'rows',
    logLabel: 'E-invoice sales ingestion failed:',
  })
);

export default router;
