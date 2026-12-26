import { Router } from 'ultimate-express';
import { ingestDailyFuturesInstitutionalPosition } from '@/domains/dailyFuturesInstitutionalPosition/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/daily-futures-institutional-position',
  summary: '向期交所抓取三大法人在各期貨商品的交易量和未平倉部位',
  description: 'data.gov.tw 11596 的固定網址 CSV，只有最新一個交易日。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向期交所抓取或解析失敗。' },
  },
});

router.post(
  '/daily-futures-institutional-position',
  ingestHandler(ingestDailyFuturesInstitutionalPosition, {
    takesForce: false,
    failed: 'Failed to fetch institutional futures positions from TAIFEX.',
    done: 'Ingested institutional futures positions',
    unit: 'rows',
    logLabel: 'Institutional futures position ingestion failed:',
  })
);

export default router;
