import { Router } from 'ultimate-express';
import { ingestMedicalProductPermit } from '@/domains/medicalProductPermit/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/medical-product-permit',
  summary: '向食藥署抓取藥品、醫療器材許可證',
  description: 'data.gov.tw 9122、9576（ZIP 裡的 CSV），一張證一筆，含已註銷的，每次都是全部的證。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向食藥署抓取或解析失敗。' },
  },
});

router.post(
  '/medical-product-permit',
  ingestHandler(ingestMedicalProductPermit, {
    takesForce: false,
    failed: 'Failed to fetch medical product permits from the Food and Drug Administration.',
    done: 'Ingested medical product permits',
    unit: 'permits',
    logLabel: 'Medical product permit ingestion failed:',
  })
);

export default router;
