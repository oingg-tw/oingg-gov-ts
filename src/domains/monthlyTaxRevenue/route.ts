import { Router } from 'ultimate-express';
import { ingestMonthlyTaxRevenue } from '@/domains/monthlyTaxRevenue/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/monthly-tax-revenue',
  summary: '向財政部抓取各縣市每月各稅目的稅收',
  description:
    'data.gov.tw 6742 的查詢網址，選全部地區和稅目，2001-01 起，分四段抓。各地區加總跟全國對不上就報錯。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向財政部抓取或解析失敗。' },
  },
});

router.post(
  '/monthly-tax-revenue',
  ingestHandler(ingestMonthlyTaxRevenue, {
    takesForce: false,
    failed: 'Failed to fetch tax revenues from the Ministry of Finance.',
    done: 'Ingested tax revenues',
    unit: 'rows',
    logLabel: 'Tax revenue ingestion failed:',
  })
);

export default router;
