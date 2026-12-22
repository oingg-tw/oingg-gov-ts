import { Router } from 'ultimate-express';
import { ingestFinancialInstitutionPostedRate } from '@/domains/financialInstitutionPostedRate/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/financial-institution-posted-rate',
  summary: '向中央銀行抓取金融機構牌告存放款利率',
  description:
    'data.gov.tw 登記的央行開放資料集（9464）固定路徑 CSV：全體銀行、信用合作社、中華郵政現行牌告的存款利率、基準利率、指數房貸指標利率、信用卡與現金卡利率，每個工作日傍晚更新。檔案是整批現況，每次匯入整批刪除重建，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳總筆數。' },
    502: { description: '向央行抓取或解析失敗。' },
  },
});

router.post(
  '/financial-institution-posted-rate',
  ingestHandler(ingestFinancialInstitutionPostedRate, {
    takesForce: false,
    failed: 'Failed to fetch posted deposit and lending rates from CBC.',
    done: 'Rebuilt posted deposit and lending rates',
    unit: 'rows',
    logLabel: 'Posted rate ingestion failed:',
  })
);

export default router;
