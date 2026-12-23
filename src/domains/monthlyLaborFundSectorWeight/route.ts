import { Router } from 'ultimate-express';
import { ingestMonthlyLaborFundSectorWeight } from '@/domains/monthlyLaborFundSectorWeight/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/monthly-labor-fund-sector-weight',
  summary: '向勞動部抓取新制、舊制勞退基金的國內股票投資類別比重',
  description: 'data.gov.tw 30814 的 CSV，只有最新一個月。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向勞動部抓取或解析失敗。' },
  },
});

router.post(
  '/monthly-labor-fund-sector-weight',
  ingestHandler(ingestMonthlyLaborFundSectorWeight, {
    takesForce: false,
    failed: 'Failed to fetch labor fund sector weights from the Ministry of Labor.',
    done: 'Ingested labor fund sector weights',
    unit: 'sectors',
    logLabel: 'Labor fund sector weight ingestion failed:',
  })
);

export default router;
