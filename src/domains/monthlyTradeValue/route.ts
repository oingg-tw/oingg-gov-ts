import { Router } from 'ultimate-express';
import { ingestMonthlyTradeValue } from '@/domains/monthlyTradeValue/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/monthly-trade-value',
  summary: '向財政部統計處抓取進出口貿易值（按 HS 類、章）',
  description:
    'data.gov.tw 8383 的查詢網址（CSV），2001-01 起每月出口、進口的總計、21 類、96 章和其他，千美元，單次回傳整段歷史。各類加總跟總計、各章加總跟類對不上就報錯。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向財政部抓取或解析失敗。' },
  },
});

router.post(
  '/monthly-trade-value',
  ingestHandler(ingestMonthlyTradeValue, {
    takesForce: false,
    failed: 'Failed to fetch trade values from the Ministry of Finance.',
    done: 'Ingested trade values',
    unit: 'rows',
    logLabel: 'Trade value ingestion failed:',
  })
);

export default router;
