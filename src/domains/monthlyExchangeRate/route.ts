import { Router } from 'ultimate-express';
import { ingestMonthlyExchangeRate } from '@/domains/monthlyExchangeRate/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/monthly-exchange-rate',
  summary: '向國際清算銀行抓取新台幣實質有效匯率，和新台幣、日圓、人民幣、歐元對美元的月平均匯率',
  description: 'BIS 統計 API 兩次請求：WS_EER（新台幣實質有效匯率，64 個經濟體，1994-01 起）、WS_XRU（各幣別對美元月平均）。單次回傳整段歷史。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向 BIS 抓取或解析失敗。' },
  },
});

router.post(
  '/monthly-exchange-rate',
  ingestHandler(ingestMonthlyExchangeRate, {
    takesForce: false,
    failed: 'Failed to fetch exchange rates from BIS.',
    done: 'Ingested effective and USD exchange rates',
    unit: 'rows',
    logLabel: 'Exchange rate ingestion failed:',
  })
);

export default router;
