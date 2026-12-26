import { Router } from 'ultimate-express';
import { ingestPension } from '@/domains/pension/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/pension',
  summary: '向勞動部抓取勞保、勞退、國民年金的級距、費率、收益率和統計',
  description:
    'data.gov.tw 登記的 CSV（45940、13335、36841、164025、6058、31705、34059、46103），一次寫八張表。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向勞動部抓取或解析失敗。' },
  },
});

router.post(
  '/pension',
  ingestHandler(ingestPension, {
    takesForce: false,
    failed: 'Failed to fetch pension data from the Ministry of Labor.',
    done: 'Ingested pension data',
    unit: 'rows',
    logLabel: 'Pension ingestion failed:',
  })
);

export default router;
