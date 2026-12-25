import { Router } from 'ultimate-express';
import { ingestDailyUsdTwdRate } from '@/domains/dailyUsdTwdRate/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { forceIngestBodySchema } from '@/shared/openapiSchemas';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/daily-usd-twd-rate',
  summary: '向央行統計資料庫抓取新台幣兌美元即期匯率日資料',
  description:
    '透過 CBC 統計資料庫 API（FileName=EG51D01en，"Spot Exchange Rates and Interest Rates on Accommodations for Usance L/C" 日頻率版本）抓取，取銀行對客戶買匯/賣匯與台北外匯市場收盤價三欄，單位是每 1 美元兌新台幣元。這份隨 CBC《金融統計月報》按月批次補上，落後一到兩個月；比它新的交易日用央行每日收盤匯率檔（data.gov.tw 7232）補收盤價，那幾天的銀行買賣匯是 null，統計資料庫補到時覆寫。不是即時報價。代碼表上的 BP01D01en 是停更序列（只到 2012-05），不能用。單次請求回傳 1992-01-04 至今全部交易日（約 9,000 筆）。依 trade_date 為主鍵；未帶 force 時同鍵覆寫（新鍵插入、值變了才更新、沒變的跳過）。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  request: { body: { required: false, content: { 'application/json': { schema: forceIngestBodySchema } } } },
  responses: {
    200: { description: '抓取完成，回傳總交易日數、實際寫入筆數與跳過筆數。' },
    400: { description: '請求的參數格式錯誤。' },
    502: { description: '向 CBC 抓取或解析失敗。' },
  },
});

router.post(
  '/daily-usd-twd-rate',
  ingestHandler(ingestDailyUsdTwdRate, {
    takesForce: true,
    failed: 'Failed to fetch USD/TWD exchange rate data from CBC.',
    done: 'Ingested USD/TWD daily rates',
    unit: 'trading days',
    logLabel: 'USD/TWD rate ingestion failed:',
  })
);

export default router;
