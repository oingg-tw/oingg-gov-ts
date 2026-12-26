import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber, parseYmdDate } from '@/shared/parseSourceValue';

export type TaibirMarketType = 'primary' | 'secondary'; // TAIBIR 01 初級發行、TAIBIR 02 次級買賣

export interface DailyTaibirRatePoint {
  tradeDate: Date;
  marketType: TaibirMarketType;
  termDays: number;
  ratePercent: number;
}

const TERMS = [10, 20, 30, 60, 90, 120, 150, 180, 365];
// 來源只有 10、20 天期的欄名多了「(比率)」
const HEADER = ['資料日期', ...TERMS.map((days) => (days <= 20 ? `${days}天期(比率)` : `${days}天期`))].join(',');
const STALE_DAYS = 14; // 春節連假最長約 11 天

// 2026-12-26 用真實檔案核對過：最近 30 個交易日，一天一列、一個天期一欄，由新到舊，沒有缺值。
export const parseDailyTaibirRate = (csv: string, marketType: TaibirMarketType): DailyTaibirRatePoint[] => {
  const [head, ...rows] = parseCsv(csv);
  if (head?.join(',') !== HEADER) throw new Error(`TAIBIR ${marketType} 的表頭欄位跟預期不符，格式可能已變更。`);
  return rows.flatMap(([date, ...rates]) => {
    const tradeDate = parseYmdDate(date, `TAIBIR ${marketType} 資料日期`);
    if (!tradeDate || rates.length !== TERMS.length) throw new Error(`TAIBIR ${marketType} 有一列看不懂：「${date}」（${rates.length} 個利率），格式可能已變更。`);
    return TERMS.map((termDays, i) => ({
      tradeDate,
      marketType,
      termDays,
      ratePercent: parseSourceNumber(rates[i], [], `TAIBIR ${marketType} ${date} ${termDays} 天期`)!,
    }));
  });
};

/** 來源只留 30 個交易日，停更卻照樣回 200 的話會安靜地缺一段，所以太久沒有新資料就當成失敗，走排程失敗的告警。 */
export const assertFresh = (points: DailyTaibirRatePoint[], now: Date): void => {
  const latest = Math.max(...points.map((p) => p.tradeDate.getTime()));
  const days = Math.floor((now.getTime() - latest) / 86_400_000);
  if (days > STALE_DAYS) throw new Error(`TAIBIR 最新資料是 ${new Date(latest).toISOString().slice(0, 10)}，已經 ${days} 天沒有新的交易日，來源可能停更。`);
};
