import { Router } from 'ultimate-express';
import { ingestAnnualIncomeTax } from '@/domains/annualIncomeTax/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/annual-income-tax',
  summary: '向財政部抓取村里所得、綜所稅分組統計，以及遺贈稅和房地產相關稅率',
  description:
    'data.gov.tw 103066、17935、8391、17873（2012 年起，一年一個檔）；稅率表 133609、135899、136321、136322、135901 放在 repo 的 data/tax。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向財政部抓取或解析失敗。' },
  },
});

router.post(
  '/annual-income-tax',
  ingestHandler(ingestAnnualIncomeTax, {
    takesForce: false,
    failed: 'Failed to fetch income tax statistics from the Ministry of Finance.',
    done: 'Ingested income tax statistics',
    unit: 'rows',
    logLabel: 'Income tax ingestion failed:',
  })
);

export default router;
