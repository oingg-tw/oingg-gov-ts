import { Router } from 'ultimate-express';
import { ingestMonthlyYouthHomeLoan } from '@/domains/monthlyYouthHomeLoan/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/monthly-youth-home-loan',
  summary: '向財政部國庫署抓取青年安心成家貸款',
  description:
    'data.gov.tw 7383 的固定路徑 CSV，只有最新一個月，各公股銀行受理和撥貸的戶數與金額。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向國庫署抓取或解析失敗。' },
  },
});

router.post(
  '/monthly-youth-home-loan',
  ingestHandler(ingestMonthlyYouthHomeLoan, {
    takesForce: false,
    failed: 'Failed to fetch youth home loans from the National Treasury Administration.',
    done: 'Ingested youth home loans',
    unit: 'rows',
    logLabel: 'Youth home loan ingestion failed:',
  })
);

export default router;
