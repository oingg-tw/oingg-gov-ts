import { Router } from 'ultimate-express';
import { ingestMonthlyWholesaleRetailFoodSales } from '@/domains/monthlyWholesaleRetailFoodSales/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/monthly-wholesale-retail-food-sales',
  summary: '向經濟部抓取批發、零售及餐飲業營業額',
  description:
    'data.gov.tw 6842 的固定路徑 CSV，1999-01 起每月 38 個行業的營業額，單次回傳整段歷史。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向經濟部抓取或解析失敗。' },
  },
});

router.post(
  '/monthly-wholesale-retail-food-sales',
  ingestHandler(ingestMonthlyWholesaleRetailFoodSales, {
    takesForce: false,
    failed: 'Failed to fetch wholesale, retail and food service sales from MOEA.',
    done: 'Ingested wholesale, retail and food service sales',
    unit: 'rows',
    logLabel: 'Wholesale, retail and food service sales ingestion failed:',
  })
);

export default router;
