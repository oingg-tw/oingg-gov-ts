import { fetchEiaDailyHistoryPage } from '@/adapters/eia/client';
import { parseDailyWtiCrudeOilPrice } from '@/domains/dailyWtiCrudeOilPrice/parser';
import { ingestSeries } from '@/shared/ingestSeries';

export const EXPORT_DATASET = 'v_daily_wti_crude_oil_prices'; // = export view 名

// RWTC：Cushing, OK WTI Spot Price FOB，1986-01-02 起，每週三公布到前幾天。
export const ingestDailyWtiCrudeOilPrice = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const rows = parseDailyWtiCrudeOilPrice(await fetchEiaDailyHistoryPage('RWTC'));
    return { tables: [{ model: 'DailyWtiCrudeOilPrice', keys: ['tradeDate'], rows }], dates: rows.map((p) => p.tradeDate), sourceLastModified: null };
  });
