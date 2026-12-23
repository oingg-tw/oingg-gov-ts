import { Router } from 'ultimate-express';
import { ingestDailyFuturesLargeTraderPosition } from '@/domains/dailyFuturesLargeTraderPosition/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/daily-futures-large-trader-position',
  summary: '向期交所抓取期貨前五大、前十大交易人的未沖銷部位',
  description: 'data.gov.tw 11337 的固定網址 CSV，只有最新一個交易日，含個股期貨。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向期交所抓取或解析失敗。' },
  },
});

router.post(
  '/daily-futures-large-trader-position',
  ingestHandler(ingestDailyFuturesLargeTraderPosition, {
    takesForce: false,
    failed: 'Failed to fetch large trader futures positions from TAIFEX.',
    done: 'Ingested large trader futures positions',
    unit: 'rows',
    logLabel: 'Large trader futures position ingestion failed:',
  })
);

export default router;
