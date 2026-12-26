import { Router } from 'ultimate-express';
import { ingestAnnualHouseholdFinance } from '@/domains/annualHouseholdFinance/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/annual-household-finance',
  summary: '向主計總處抓取家庭收支調查：各家庭型態、所得五等分的所得、支出、儲蓄',
  description:
    'data.gov.tw 45126、76265、79207、54823、91925、98834、98835、93950、6588，1998 年起，每個檔都是整段歷史。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向主計總處抓取或解析失敗。' },
  },
});

router.post(
  '/annual-household-finance',
  ingestHandler(ingestAnnualHouseholdFinance, {
    takesForce: false,
    failed: 'Failed to fetch household finances from DGBAS.',
    done: 'Ingested household finances',
    unit: 'rows',
    logLabel: 'Household finance ingestion failed:',
  })
);

export default router;
