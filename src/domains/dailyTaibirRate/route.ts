import { Router } from 'ultimate-express';
import { ingestDailyTaibirRate } from '@/domains/dailyTaibirRate/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/daily-taibir-rate',
  summary: '向集保結算所抓取 TAIBIR 短期票券每日利率',
  description:
    'data.gov.tw 11473（初級發行）、11474（次級買賣）的固定路徑 CSV，最近 30 個交易日、9 個天期的定盤利率。最新資料超過 14 天就回失敗。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向集保結算所抓取或解析失敗，或來源太久沒有新資料。' },
  },
});

router.post(
  '/daily-taibir-rate',
  ingestHandler(ingestDailyTaibirRate, {
    takesForce: false,
    failed: 'Failed to fetch TAIBIR rates from TDCC.',
    done: 'Ingested TAIBIR rates',
    unit: 'rows',
    logLabel: 'TAIBIR rate ingestion failed:',
  })
);

export default router;
