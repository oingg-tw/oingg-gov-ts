import { Router } from 'ultimate-express';
import { ingestMonthlyInsuranceMarket } from '@/domains/monthlyInsuranceMarket/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/monthly-insurance-market',
  summary: '向保險事業發展中心抓取各險種每月保費、給付和年度指標',
  description:
    'data.gov.tw 104113、104127、104086、104111、13514、13519，每個檔都是整段歷史。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向保險事業發展中心抓取或解析失敗。' },
  },
});

router.post(
  '/monthly-insurance-market',
  ingestHandler(ingestMonthlyInsuranceMarket, {
    takesForce: false,
    failed: 'Failed to fetch insurance market data from the Taiwan Insurance Institute.',
    done: 'Ingested insurance market data',
    unit: 'rows',
    logLabel: 'Insurance market ingestion failed:',
  })
);

export default router;
