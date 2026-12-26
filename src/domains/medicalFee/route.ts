import { Router } from 'ultimate-express';
import { ingestMedicalFee } from '@/domains/medicalFee/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/medical-fee',
  summary: '向健保署抓取各院所自付差額醫材收費和醫療服務支付標準',
  description:
    'data.gov.tw 127336、174450，都是現況，來源沒有的列會跟著刪。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向健保署抓取或解析失敗。' },
  },
});

router.post(
  '/medical-fee',
  ingestHandler(ingestMedicalFee, {
    takesForce: false,
    failed: 'Failed to fetch medical fees from the National Health Insurance Administration.',
    done: 'Ingested medical fees',
    unit: 'rows',
    logLabel: 'Medical fee ingestion failed:',
  })
);

export default router;
