import { Router } from 'ultimate-express';
import { ingestMonthlyLaborPensionFundReturn } from '@/domains/monthlyLaborPensionFundReturn/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/monthly-labor-pension-fund-return',
  summary: '向勞動部抓取新制勞退基金的收益率',
  description: 'data.gov.tw 6449 的 CSV，2012-10 起每月，單次回傳整段歷史。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向勞動部抓取或解析失敗。' },
  },
});

router.post(
  '/monthly-labor-pension-fund-return',
  ingestHandler(ingestMonthlyLaborPensionFundReturn, {
    takesForce: false,
    failed: 'Failed to fetch labor pension fund returns from the Ministry of Labor.',
    done: 'Ingested labor pension fund returns',
    unit: 'months',
    logLabel: 'Labor pension fund return ingestion failed:',
  })
);

export default router;
