import { fetchBisSeries } from '@/adapters/bis/client';
import { parseMonthlyEffectiveExchangeRate, parseMonthlyUsdExchangeRate } from '@/domains/monthlyExchangeRate/parser';
import { latestDate, monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// = export view 名。對美元匯率（v_monthly_usd_exchange_rates）同一次匯入寫，沒有自己的紀錄，做法同 v_monthly_cpi_items。
export const EXPORT_DATASET = 'v_monthly_effective_exchange_rates';

export const ingestMonthlyExchangeRate = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const effective = await fetchBisSeries('WS_EER', 'M.R.B.TW'); // 每月、實質、廣義（64 個經濟體）、臺灣
    const perUsd = await fetchBisSeries('WS_XRU', 'M.TW+JP+CN+XM..A'); // 每月平均；XM 是歐元區，1999 年以前是歐洲貨幣單位換算
    const rows = parseMonthlyEffectiveExchangeRate(effective.content);
    return {
      tables: [
        { model: 'MonthlyEffectiveExchangeRate', keys: ['year', 'month'], rows },
        { model: 'MonthlyUsdExchangeRate', keys: ['year', 'month', 'currencyCode'], rows: parseMonthlyUsdExchangeRate(perUsd.content) },
      ],
      dates: rows.map((p) => monthStart(p.year, p.month)),
      sourceLastModified: latestDate([effective.lastModified, perUsd.lastModified]),
    };
  });
