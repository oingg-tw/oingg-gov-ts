import { Router } from 'ultimate-express';
import { ingestMonthlyTownshipPopulation } from '@/domains/monthlyTownshipPopulation/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/monthly-township-population',
  summary: '向內政部戶政司抓取鄉鎮市區人口',
  description:
    '戶政司 OpenAPI 的 ODRP010（出生、死亡、結婚、離婚）和 ODRP014（單一年齡人口），村里資料加總到 368 個鄉鎮市區。每次抓最新一個月，再補幾個還沒有的舊月份，補到 2018-01 為止。人數對不上就報錯。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向戶政司抓取或解析失敗。' },
  },
});

router.post(
  '/monthly-township-population',
  ingestHandler(ingestMonthlyTownshipPopulation, {
    takesForce: false,
    failed: 'Failed to fetch township populations from the Department of Household Registration.',
    done: 'Ingested township populations',
    unit: 'rows',
    logLabel: 'Township population ingestion failed:',
  })
);

export default router;
