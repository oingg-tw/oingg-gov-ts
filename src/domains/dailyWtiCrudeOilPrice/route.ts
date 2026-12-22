import { Router } from 'ultimate-express';
import { ingestDailyWtiCrudeOilPrice } from '@/domains/dailyWtiCrudeOilPrice/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/daily-wti-crude-oil-price',
  summary: '向美國能源資訊署抓取西德州原油現貨價',
  description: 'EIA 歷史資料頁（RWTC）的表格，1986-01-02 起每日，單次回傳整段歷史，每週三更新。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向 EIA 抓取或解析失敗。' },
  },
});

router.post(
  '/daily-wti-crude-oil-price',
  ingestHandler(ingestDailyWtiCrudeOilPrice, {
    takesForce: false,
    failed: 'Failed to fetch the WTI crude oil price from EIA.',
    done: 'Ingested WTI crude oil prices',
    unit: 'days',
    logLabel: 'WTI crude oil price ingestion failed:',
  })
);

export default router;
