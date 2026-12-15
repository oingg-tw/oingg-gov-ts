import prisma from '@/adapters/prisma/index';
import { upsertRows } from '@/shared/upsertRows';
import { fetchCbcItem } from '@/adapters/cbc';
import { parseMonthlyCapitalMarketRates, parseMonthlyGovBondYield10y } from '@/domains/govBondYield10y/parser';
import type { MonthlyGovBondYield10yPoint } from '@/domains/govBondYield10y/types';
import { latestDate, monthStart, recordIngestionRun, type RunStatus } from '@/shared/ingestionRun';

const ITEM_CODE = 'EG43M01en';
export const EXPORT_DATASET = 'v_monthly_gov_bond_yields_10y'; // = export view 名（詞彙表：鍵跟著 view 改名）

export interface IngestGovBondYield10yResult {
  success: boolean;
  totalPoints: number;
  fetched: number;
  skipped: number;
  capitalMarketRatePoints?: number; // 整張表 20 欄的長表列數（monthly_capital_market_rate）
  error?: string;
}

const recordRun = (status: RunStatus, points: MonthlyGovBondYield10yPoint[]) =>
  recordIngestionRun({ dataset: EXPORT_DATASET, status, dataDate: latestDate(points.map((p) => monthStart(p.year, p.month))), rowCount: points.length });

// CBC 這個端點本身不分頁、不需要重複請求，一次請求就拿到 1987-M5 至今整段月資料。跟
// quarterlyGdp/monthlyUnemploymentRate 一樣用整批寫入，不是逐月 findUnique+upsert——後者在 Neon
// 的網路延遲下每筆兩次往返，量一大就很慢（monthlyCpi 4,376 筆實測跑了近 10 分鐘，這個 domain 只有
// 369 筆問題不大，但改成同一套寫法純粹圖一致，之後有人抄這個 domain 當範本不會抄到慢的版本）。
// force 時整批刪除重建，不 force 時同鍵覆寫（shared/upsertRows.ts）。
// 2026-11-23 起同一份回應也寫整張表 20 欄（monthly_capital_market_rate → v_monthly_capital_market_rates），
// 不另開 job 重抓同一個檔。ingestion_runs 仍記在 v_monthly_gov_bond_yields_10y 底下，列數是十年期那支的。
export const ingestMonthlyGovBondYield10y = async (force = false): Promise<IngestGovBondYield10yResult> => {
  let raw;
  try {
    raw = await fetchCbcItem(ITEM_CODE);
  } catch (error) {
    await recordRun('failed', []);
    return { success: false, totalPoints: 0, fetched: 0, skipped: 0, error: error instanceof Error ? error.message : String(error) };
  }

  let points;
  let rates;
  try {
    points = parseMonthlyGovBondYield10y(raw);
    rates = parseMonthlyCapitalMarketRates(raw);
  } catch (error) {
    await recordRun('failed', []);
    return { success: false, totalPoints: 0, fetched: 0, skipped: 0, error: error instanceof Error ? error.message : String(error) };
  }

  const data = points.map((p) => ({ year: p.year, month: p.month, yieldRate: p.yieldRate }));

  let fetched: number;
  let skipped: number;
  if (force) {
    await prisma.$transaction(
      [
        prisma.monthlyGovBondYield10y.deleteMany({}),
        prisma.monthlyGovBondYield10y.createMany({ data }),
        prisma.monthlyCapitalMarketRate.deleteMany({}),
        prisma.monthlyCapitalMarketRate.createMany({ data: rates }),
      ],
      { timeout: 30000 }
    );
    fetched = points.length;
    skipped = 0;
  } else {
    const { inserted, updated } = await upsertRows('MonthlyGovBondYield10y', ['year', 'month'], data);
    fetched = inserted + updated;
    skipped = points.length - fetched;
    await upsertRows('MonthlyCapitalMarketRate', ['year', 'month', 'category'], rates);
  }

  await recordRun('success', points);
  return { success: true, totalPoints: points.length, fetched, skipped, capitalMarketRatePoints: rates.length };
};
