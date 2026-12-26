import { Router } from 'ultimate-express';
import { ingestInsurerFinancial } from '@/domains/insurerFinancial/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/insurer-financial',
  summary: '匯入保險公司財報摘要和業務概況（檔案在 repo 的 data/insurer）',
  description:
    'data.gov.tw 7190、7193、7194，每家公司只有最新一期。觀測站擋 Cloud Run，2026 Q3 那一份隨程式部署，是固定資料，不再更新。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '讀檔或解析失敗。' },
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
