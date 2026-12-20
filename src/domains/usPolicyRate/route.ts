import { Router } from 'ultimate-express';
import { ingestUsPolicyRate } from '@/domains/usPolicyRate/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/us-policy-rate',
  summary: '向聯準會網站抓取美國聯邦基金目標利率的歷次調整事件',
  description:
    '抓聯準會理事會網站 Open Market Operations 的兩頁（openmarket.htm 是 2003 年以後、openmarket_archive.htm 是 1990～2002 年），每列是一次調整的生效日和目標水準。Fed 在 2008-12-16 把制度從單一目標改為目標區間；單一目標值那段把上下限存成同一個數字，讓下游一套欄位邏輯就能通用。形狀跟 cbc_policy_rate 一致（每列一次調整）。2026-12-21 以前走 FRED 的 fredgraph.csv（DFEDTAR、DFEDTARU、DFEDTARL），FRED 開始擋自動下載後改抓聯準會；1990-07-13 以前的 76 筆（1982-09-27 起）聯準會網站沒有，保留 FRED 時期存的值。沒有 force 參數，每次重建 1990-07-13 以後那段（約 110 筆）。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '重建完成，回傳事件筆數。' },
    502: { description: '向聯準會網站抓取或解析失敗。' },
  },
});

router.post(
  '/us-policy-rate',
  ingestHandler(ingestUsPolicyRate, {
    takesForce: false,
    failed: 'Failed to fetch US federal funds target rate from the Federal Reserve.',
    done: 'Rebuilt US policy rate changes',
    unit: 'events',
    logLabel: 'US policy rate ingestion failed:',
  })
);

export default router;
