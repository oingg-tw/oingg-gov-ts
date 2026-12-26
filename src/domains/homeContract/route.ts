import { Router } from 'ultimate-express';
import { ingestHomeContract } from '@/domains/homeContract/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/home-contract',
  summary: '向聯徵中心抓取個人買房契約單價',
  description: 'data.gov.tw 11724，逐筆的是 2023 年第 1 季起整段，分位數只有最新一季。跟資料庫比過，多的新增、不見的刪掉，沒有 force。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '抓取完成，回傳筆數。' },
    502: { description: '向聯徵中心抓取或解析失敗。' },
  },
});

router.post(
  '/home-contract',
  ingestHandler(ingestHomeContract, {
    takesForce: false,
    failed: 'Failed to fetch home contracts from the Joint Credit Information Center.',
    done: 'Ingested home contracts',
    unit: 'rows',
    logLabel: 'Home contract ingestion failed:',
  })
);

export default router;
