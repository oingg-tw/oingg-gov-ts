import { Router } from 'ultimate-express';
import { ingestBimonthlyBusinessSales } from '@/domains/bimonthlyBusinessSales/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/bimonthly-business-sales',
  summary: '向財政部統計處抓取營利事業家數和銷售額（按稅務行業）',
  description:
    'data.gov.tw 8468、90558、161861 的查詢網址（CSV），2013-01 起全國各稅務行業（大、中、小類）的家數和銷售額，分三次行業分類修訂，單次回傳整段歷史。各大類加總跟總計對不上就報錯。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向財政部抓取或解析失敗。' },
  },
});

router.post(
  '/bimonthly-business-sales',
  ingestHandler(ingestBimonthlyBusinessSales, {
    takesForce: false,
    failed: 'Failed to fetch business sales from the Ministry of Finance.',
    done: 'Ingested business sales',
    unit: 'rows',
    logLabel: 'Business sales ingestion failed:',
  })
);

export default router;
