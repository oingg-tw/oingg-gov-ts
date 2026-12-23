import { Router } from 'ultimate-express';
import { ingestMonthlyBuildingPermit } from '@/domains/monthlyBuildingPermit/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/monthly-building-permit',
  summary: '向內政部抓取各縣市建造執照、使用執照的件數、樓地板面積和造價',
  description: 'data.gov.tw 13481、13488，內政部統計查詢網，2006-01 起各縣市各用途的月資料，每次抓整段歷史（6 個請求）。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向內政部抓取或解析失敗。' },
  },
});

router.post(
  '/monthly-building-permit',
  ingestHandler(ingestMonthlyBuildingPermit, {
    takesForce: false,
    failed: 'Failed to fetch building permits from the Ministry of the Interior.',
    done: 'Ingested building permits',
    unit: 'rows',
    logLabel: 'Building permit ingestion failed:',
  })
);

export default router;
