import { Router } from 'ultimate-express';
import { ingestMonthlyOwnershipRegistration } from '@/domains/monthlyOwnershipRegistration/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/monthly-ownership-registration',
  summary: '向內政部抓取建物、土地所有權登記（按登記原因）',
  description:
    'data.gov.tw 13898（建物）、13867（土地）備註寫的查詢網址，1999-01 起各縣市每月第一次登記、買賣、拍賣、繼承、贈與等 12 種登記的件數和面積，單次回傳整段歷史。縣市加總跟全國、各原因加總跟總計對不上就報錯。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向內政部抓取或解析失敗。' },
  },
});

router.post(
  '/monthly-ownership-registration',
  ingestHandler(ingestMonthlyOwnershipRegistration, {
    takesForce: false,
    failed: 'Failed to fetch ownership registrations from the Ministry of the Interior.',
    done: 'Ingested ownership registrations',
    unit: 'rows',
    logLabel: 'Ownership registration ingestion failed:',
  })
);

export default router;
