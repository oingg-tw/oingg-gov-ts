import { Router } from 'ultimate-express';
import { ingestLandPrice } from '@/domains/landPrice/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/land-price',
  summary: '向內政部抓取都市地價指數和公告地價、現值調幅',
  description:
    'data.gov.tw 14527 備註寫的查詢網址，加 24812、24814。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向內政部抓取或解析失敗。' },
  },
});

router.post(
  '/land-price',
  ingestHandler(ingestLandPrice, {
    takesForce: false,
    failed: 'Failed to fetch land prices from the Ministry of the Interior.',
    done: 'Ingested land prices',
    unit: 'rows',
    logLabel: 'Land price ingestion failed:',
  })
);

export default router;
