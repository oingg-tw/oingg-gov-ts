import { Router } from 'ultimate-express';
import { ingestMonthlyTaipeiHousingPriceIndex } from '@/domains/monthlyTaipeiHousingPriceIndex/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/monthly-taipei-housing-price-index',
  summary: '向臺北市地政局抓取住宅價格月指數',
  description:
    'data.gov.tw 121381 的固定路徑 CSV（Big5），2012-08 起臺北市全市、公寓、大樓、小宅的住宅價格指數和標準住宅價格，單次回傳整段歷史。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向臺北市地政局抓取或解析失敗。' },
  },
});

router.post(
  '/monthly-taipei-housing-price-index',
  ingestHandler(ingestMonthlyTaipeiHousingPriceIndex, {
    takesForce: false,
    failed: 'Failed to fetch the Taipei housing price index.',
    done: 'Ingested the Taipei housing price index',
    unit: 'rows',
    logLabel: 'Taipei housing price index ingestion failed:',
  })
);

export default router;
