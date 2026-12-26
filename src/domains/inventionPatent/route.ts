import { Router } from 'ultimate-express';
import { ingestInventionPatent } from '@/domains/inventionPatent/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/invention-patent',
  summary: '向智慧財產局抓取核准公告的發明專利',
  description: 'data.gov.tw 30126，一件專利一筆。抓上個月和這個月公告的，再往回補還沒有的年份（到 1973 年），補完就只抓最新的。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向智慧財產局抓取或解析失敗。' },
  },
});

router.post(
  '/invention-patent',
  ingestHandler(ingestInventionPatent, {
    takesForce: false,
    failed: 'Failed to fetch invention patents from the Intellectual Property Office.',
    done: 'Ingested invention patents',
    unit: 'patents',
    logLabel: 'Invention patent ingestion failed:',
  })
);

export default router;
