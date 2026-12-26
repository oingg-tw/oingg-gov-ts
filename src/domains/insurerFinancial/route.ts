import { Router } from 'ultimate-express';
import { ingestInsurerFinancial } from '@/domains/insurerFinancial/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/insurer-financial',
  summary: '向保險業公開資訊觀測站抓取保險公司財報摘要和業務概況',
  description:
    'data.gov.tw 7190、7193、7194，每家公司只有最新一期。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向保險業公開資訊觀測站抓取或解析失敗。' },
  },
});

router.post(
  '/insurer-financial',
  ingestHandler(ingestInsurerFinancial, {
    takesForce: false,
    failed: 'Failed to fetch insurer financials from the Insurance Bureau.',
    done: 'Ingested insurer financials',
    unit: 'rows',
    logLabel: 'Insurer financial ingestion failed:',
  })
);

export default router;
