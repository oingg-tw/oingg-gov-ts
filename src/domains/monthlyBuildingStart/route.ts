import { Router } from 'ultimate-express';
import { ingestMonthlyBuildingStart } from '@/domains/monthlyBuildingStart/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/monthly-building-start',
  summary: '向內政部抓取建築物開工統計',
  description:
    'data.gov.tw 13490 備註寫的查詢網址，2009-01 起各縣市每月開工的件數、棟數、樓地板面積和工程造價，單次回傳整段歷史。縣市加總跟全國對不上就報錯。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向內政部抓取或解析失敗。' },
  },
});

router.post(
  '/monthly-building-start',
  ingestHandler(ingestMonthlyBuildingStart, {
    takesForce: false,
    failed: 'Failed to fetch building starts from the Ministry of the Interior.',
    done: 'Ingested building starts',
    unit: 'rows',
    logLabel: 'Building start ingestion failed:',
  })
);

export default router;
