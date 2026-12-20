import { Router } from 'ultimate-express';
import { ingestQuarterlyUsGnpDeflator } from '@/domains/quarterlyUsGnpDeflator/service';
import { ingestHandler } from '@/shared/ingestHandler';
import { registry } from '@/adapters/swagger/registry';

const router = Router();

registry.registerPath({
  method: 'post',
  path: '/api/ingest/quarterly-us-gnp-deflator',
  summary: '向 BEA 抓取美國 GNP 隱含物價平減指數季資料（A001RD，即 FRED 的 GNPDEF）',
  description:
    '透過 BEA（美國經濟分析局）iTable 網頁取表格資料的請求（免 API key）抓 NIPA Table 1.1.9 第 27 行 Gross national product，1947Q1 起，指數基期 2017 = 100。2026-12-21 以前走 FRED 的 fredgraph.csv（GNPDEF），FRED 開始擋自動下載後改成直接向 BEA 抓，值相同。用途是 analysis-ts 的 Ohlson O-Score：SIZE = log(總資產 × 美元匯率 ÷ GNP 物價指數)，指數要以 1968 年（四季平均）為基準重新標準化，這件事由下游做，本表存 BEA 原值。沒有 force 參數——BEA 每季發布後接下來兩個月各修正一次，所以每次呼叫都整批刪除重建（300 多筆），確保修正值進來。',
  tags: ['Ingestion'],
  security: [{ TaskSecret: [] }],
  responses: {
    200: { description: '重建完成，回傳季數。' },
    502: { description: '向 BEA 抓取或解析失敗。' },
  },
});

router.post(
  '/quarterly-us-gnp-deflator',
  ingestHandler(ingestQuarterlyUsGnpDeflator, {
    takesForce: false,
    failed: 'Failed to fetch GNP deflator data from BEA.',
    done: 'Rebuilt US GNP deflator series',
    unit: 'quarters',
    logLabel: 'US GNP deflator ingestion failed:',
  })
);

export default router;
