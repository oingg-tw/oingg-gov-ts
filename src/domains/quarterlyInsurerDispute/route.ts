import { Router } from 'ultimate-express';
import { ingestQuarterlyInsurerDispute } from '@/domains/quarterlyInsurerDispute/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/quarterly-insurer-dispute',
  summary: '向金融消費評議中心抓取各保險公司的申訴率和申請評議率',
  description: 'data.gov.tw 11899、11903 的四個 CSV（壽險、產險各兩個），只有最新一季。同鍵覆寫，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向評議中心抓取或解析失敗。' },
  },
});

router.post(
  '/quarterly-insurer-dispute',
  ingestHandler(ingestQuarterlyInsurerDispute, {
    takesForce: false,
    failed: 'Failed to fetch insurer disputes from the Financial Ombudsman Institution.',
    done: 'Ingested insurer disputes',
    unit: 'insurers',
    logLabel: 'Insurer dispute ingestion failed:',
  })
);

export default router;
