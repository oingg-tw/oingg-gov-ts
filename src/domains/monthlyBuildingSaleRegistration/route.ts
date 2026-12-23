import { Router } from 'ultimate-express';
import { ingestMonthlyBuildingSaleRegistration } from '@/domains/monthlyBuildingSaleRegistration/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/monthly-building-sale-registration',
  summary: '向內政部抓取各縣市建物買賣移轉登記的棟數和面積',
  description: 'data.gov.tw 13898，內政部統計查詢網，1999-01 起各縣市的月資料，單次回傳整段歷史。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向內政部抓取或解析失敗。' },
  },
});

router.post(
  '/monthly-building-sale-registration',
  ingestHandler(ingestMonthlyBuildingSaleRegistration, {
    takesForce: false,
    failed: 'Failed to fetch building sale registrations from the Ministry of the Interior.',
    done: 'Ingested building sale registrations',
    unit: 'rows',
    logLabel: 'Building sale registration ingestion failed:',
  })
);

export default router;
