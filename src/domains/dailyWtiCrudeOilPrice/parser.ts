import { parseSourceNumber } from '@/shared/parseSourceValue';

export interface DailyWtiCrudeOilPricePoint {
  tradeDate: Date;
  priceUsdPerBarrel: number; // 美元／桶；2020-04-20 是 -36.98
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_MS = 86_400_000;
const WEEK_CELL = /<td class='B6'>/g;
const WEEK_ROW = /<td class='B6'>([^<]*)<\/td>((?:\s*<td class='B3'>[^<]*<\/td>){5})/g;

// 2026-12-22 用真實頁面核對過：一週一列，第一格是「1986 Jan- 6 to Jan-10」，後面五格是週一到週五；沒有交易或還沒公布的那天是空白。
export const parseDailyWtiCrudeOilPrice = (html: string): DailyWtiCrudeOilPricePoint[] => {
  if (!html.includes('Cushing, OK WTI Spot Price FOB  (Dollars per Barrel)')) throw new Error('EIA 頁面不是西德州原油現貨價（美元／桶），來源可能已變更。');
  const weeks = [...html.matchAll(WEEK_ROW)];
  if (weeks.length !== [...html.matchAll(WEEK_CELL)].length) throw new Error('EIA 西德州原油的表格有一列不是五天，來源格式可能已變更。');
  return weeks.flatMap(([, label = '', cells = '']) => {
    const week = label.replace(/&nbsp;/g, ' ').trim();
    const [, year, startMonth = '', startDay, endMonth = '', endDay] = /^(\d{4}) ([A-Z][a-z]{2})- ?(\d{1,2}) to ([A-Z][a-z]{2})- ?(\d{1,2})$/.exec(week) ?? [];
    const monday = Date.UTC(Number(year), MONTHS.indexOf(startMonth), Number(startDay));
    const friday = new Date(monday + 4 * DAY_MS);
    // 起日要是週一，迄日要剛好是四天後，兩個都對才確定每一格是哪一天
    if (new Date(monday).getUTCDay() !== 1 || friday.getUTCMonth() !== MONTHS.indexOf(endMonth) || friday.getUTCDate() !== Number(endDay)) {
      throw new Error(`EIA 西德州原油：無法解析的週別「${week}」，來源格式可能已變更。`);
    }
    return [...cells.matchAll(/'B3'>([^<]*)</g)].flatMap(([, cell], i) => {
      const priceUsdPerBarrel = parseSourceNumber(cell, [''], `西德州原油 ${week} 第 ${i + 1} 天`);
      return priceUsdPerBarrel === null ? [] : [{ tradeDate: new Date(monday + i * DAY_MS), priceUsdPerBarrel }];
    });
  });
};
