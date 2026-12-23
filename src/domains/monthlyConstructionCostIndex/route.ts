import { Router } from 'ultimate-express';
import { ingestMonthlyConstructionCostIndex } from '@/domains/monthlyConstructionCostIndex/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/monthly-construction-cost-index',
  summary: '向主計總處抓取營造工程物價指數',
  description: 'data.gov.tw 8246 的固定路徑 XML，1991-01 起 29 項的指數和年增率，單次回傳整段歷史。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向主計總處抓取或解析失敗。' },
  },
});

router.post(
  '/monthly-construction-cost-index',
  ingestHandler(ingestMonthlyConstructionCostIndex, {
    takesForce: false,
    failed: 'Failed to fetch construction cost indices from DGBAS.',
    done: 'Ingested construction cost indices',
    unit: 'rows',
    logLabel: 'Construction cost index ingestion failed:',
  })
);

export default router;
