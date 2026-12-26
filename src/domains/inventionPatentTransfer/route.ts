import { Router } from 'ultimate-express';
import { ingestInventionPatentTransfer } from '@/domains/inventionPatentTransfer/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/invention-patent-transfer',
  summary: '向智慧財產局抓取發明專利的讓與紀錄',
  description: 'data.gov.tw 30128，一件專利的一次讓與一筆，每次抓整份。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向智慧財產局抓取或解析失敗。' },
  },
});

router.post(
  '/invention-patent-transfer',
  ingestHandler(ingestInventionPatentTransfer, {
    takesForce: false,
    failed: 'Failed to fetch invention patent transfers from the Intellectual Property Office.',
    done: 'Ingested invention patent transfers',
    unit: 'transfers',
    logLabel: 'Invention patent transfer ingestion failed:',
  })
);

export default router;
