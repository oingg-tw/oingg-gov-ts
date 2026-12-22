import { Router } from 'ultimate-express';
import { ingestMonthlyPurchasingManagersIndex } from '@/domains/monthlyPurchasingManagersIndex/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/monthly-purchasing-managers-index',
  summary: '向國發會抓取臺灣採購經理人指數（PMI、NMI）',
  description: 'data.gov.tw 6100 的固定路徑 CSV，2012-07 起每月，單次回傳整段歷史。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向國發會抓取或解析失敗。' },
  },
});

router.post(
  '/monthly-purchasing-managers-index',
  ingestHandler(ingestMonthlyPurchasingManagersIndex, {
    takesForce: false,
    failed: 'Failed to fetch purchasing managers index from NDC.',
    done: 'Ingested purchasing managers index',
    unit: 'months',
    logLabel: 'Purchasing managers index ingestion failed:',
  })
);

export default router;
