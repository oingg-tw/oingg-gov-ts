import { Router } from 'ultimate-express';
import { ingestDailyUsTreasuryYield10y } from '@/domains/dailyUsTreasuryYield10y/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/daily-us-treasury-yield-10y',
  summary: '向美國財政部抓取 10 年期公債殖利率',
  description: '每日票面殖利率曲線的 CSV，1990-01-02 起，只取 10 年期。單次回傳整段歷史。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向美國財政部抓取或解析失敗。' },
  },
});

router.post(
  '/daily-us-treasury-yield-10y',
  ingestHandler(ingestDailyUsTreasuryYield10y, {
    takesForce: false,
    failed: 'Failed to fetch the 10-year Treasury yield from the US Treasury.',
    done: 'Ingested US 10-year Treasury yields',
    unit: 'days',
    logLabel: 'US Treasury yield ingestion failed:',
  })
);

export default router;
