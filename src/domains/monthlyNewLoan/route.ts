import { Router } from 'ultimate-express';
import { ingestMonthlyNewLoan } from '@/domains/monthlyNewLoan/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/monthly-new-loan',
  summary: '向金融聯合徵信中心抓取每月新增房貸、個人信貸的金額與平均利率',
  description:
    'data.gov.tw 登記的聯徵中心開放資料集三份固定路徑 CSV：房貸年齡別（21946）、個人信貸年齡別（24633）、房貸縣市別（21948），2012-01 起每月。每份都是整段歷史，每次匯入整批刪除重建，沒有 force。來源登記每 3 個月更新一次。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳三份合計的筆數。' },
    502: { description: '向聯徵中心抓取或解析失敗。' },
  },
});

router.post(
  '/monthly-new-loan',
  ingestHandler(ingestMonthlyNewLoan, {
    takesForce: false,
    failed: 'Failed to fetch new mortgage and personal loan statistics from JCIC.',
    done: 'Rebuilt monthly new loan statistics',
    unit: 'rows',
    logLabel: 'Monthly new loan ingestion failed:',
  })
);

export default router;
