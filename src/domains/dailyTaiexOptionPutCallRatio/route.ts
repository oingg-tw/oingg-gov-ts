import { Router } from 'ultimate-express';
import { ingestDailyTaiexOptionPutCallRatio } from '@/domains/dailyTaiexOptionPutCallRatio/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/daily-taiex-option-put-call-ratio',
  summary: '向期交所抓取臺指選擇權賣權對買權的比率',
  description: 'data.gov.tw 11322 的固定網址 CSV，最近約一個月。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向期交所抓取或解析失敗。' },
  },
});

router.post(
  '/daily-taiex-option-put-call-ratio',
  ingestHandler(ingestDailyTaiexOptionPutCallRatio, {
    takesForce: false,
    failed: 'Failed to fetch the TAIEX option put/call ratio from TAIFEX.',
    done: 'Ingested TAIEX option put/call ratios',
    unit: 'days',
    logLabel: 'TAIEX option put/call ratio ingestion failed:',
  })
);

export default router;
