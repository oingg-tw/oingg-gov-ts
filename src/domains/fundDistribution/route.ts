import { Router } from 'ultimate-express';
import { ingestFundDistribution } from '@/domains/fundDistribution/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { forceIngestBodySchema } from '@/shared/openapiSchemas';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/fund-distribution',
  summary: '向投信投顧公會(SITCA)抓取境內基金配息資料',
  description:
    '透過 data.gov.tw 登記的 SITCA 開放資料集（160547）固定路徑 CSV（無查詢式 API）抓取，涵蓋全體境內基金（含 ETF）的配息基準日、除息日、收益分配發放日、每單位分派金額和配息幣別。檔案是滾動窗口（約最近一個月的配息基準日），不是完整歷史，要天天抓才累積得起來。依 (fund_tax_id, record_date) 為主鍵；未帶 force 時同鍵覆寫（新鍵插入、值變了才更新、沒變的跳過）。帶 force 只重寫這份檔案裡的配息基準日，更早的歷史不動（來源補不回來）。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  request: {
    body: { required: false, content: { 'application/json': { schema: forceIngestBodySchema } } },
  },
  responses: {
    200: { description: '抓取完成，回傳總筆數、實際寫入筆數與跳過筆數。' },
    400: { description: '請求的參數格式錯誤。' },
    502: { description: '向 SITCA 抓取或解析失敗。' },
  },
});

router.post(
  '/fund-distribution',
  ingestHandler(ingestFundDistribution, {
    takesForce: true,
    failed: 'Failed to fetch fund distribution data from SITCA.',
    done: 'Ingested fund distribution data',
    unit: 'points',
    logLabel: 'Fund distribution ingestion failed:',
  })
);

export default router;
