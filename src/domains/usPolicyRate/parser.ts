import type { UsPolicyRatePoint } from '@/domains/usPolicyRate/types';
import { parseSourceNumber } from '@/shared/parseSourceValue';

// 聯準會 Open Market Operations 頁（見 adapters/fed/client.ts）：每年一段 `<h4>YYYY</h4>` 接一張表，
// 欄位是 Date | Increase | Decrease | Level (%)。Date 是「December 10」這種月日，有的帶註腳星號（2020 的 March 4*）；
// Level 是「4.00-4.25」（2008-12-16 起的區間）或「5.25」（之前的單一目標，上下限存同一個數字，下游一套欄位就能通用）。
// 每列就是一次調整，不用再找變動點。
// 2026-12-21 跟 FRED 時期存進 PRD 的 111 筆（1990-07-13 起）比：水準全部相同，有 4 筆日期差一天，以聯準會的生效日為準
// （聯準會 1990-11-13、1990-12-18、2015-12-17、2016-12-15，FRED 是 1990-11-14、1990-12-19、2015-12-16、2016-12-14）。
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const HEADER = 'Date|Increase|Decrease|Level (%)';

const cellText = (html: string): string => html.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim();

const parseRow = (year: number, cells: string[], label: string): UsPolicyRatePoint => {
  const date = /^([A-Z][a-z]+) (\d{1,2})\*?$/.exec(cells[0] ?? '');
  const month = MONTHS.indexOf(date?.[1] ?? '');
  const effectiveDate = new Date(Date.UTC(year, month, Number(date?.[2])));
  if (!date || month < 0 || effectiveDate.getUTCMonth() !== month) {
    throw new Error(`聯準會 ${label} ${year} 年有一列日期看不懂（「${cells[0]}」），格式可能已變更。`);
  }
  const [lowerRaw, upperRaw = lowerRaw, ...extra] = (cells[3] ?? '').split('-');
  const field = `聯準會 ${label} ${year} ${cells[0]} 的 Level`;
  const targetLower = parseSourceNumber(lowerRaw, [], field)!;
  const targetUpper = parseSourceNumber(upperRaw, [], field)!;
  if (extra.length > 0 || targetLower > targetUpper) throw new Error(`${field}「${cells[3]}」看不懂，格式可能已變更。`);
  return { effectiveDate, targetUpper, targetLower };
};

// 只認得出來的格式：表頭不對、一列不是四格、日期或水準看不懂都丟錯。頁面沒到 </html> 就是沒下載完，也丟錯——
// 服務會刪掉這兩頁涵蓋範圍的舊資料再寫，少抓幾年等於把那幾年刪掉。
export const parseOpenMarketPage = (html: string, label: string): UsPolicyRatePoint[] => {
  if (!html.includes('</html>')) throw new Error(`聯準會 ${label} 頁不完整（沒有 </html>），可能沒下載完。`);
  const sections = html.split(/<h4>(\d{4})<\/h4>/);
  const points: UsPolicyRatePoint[] = [];
  for (let i = 1; i < sections.length; i += 2) {
    const year = Number(sections[i]);
    const table = sections[i + 1]!.split('</table>')[0]!;
    const header = [...table.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((m) => cellText(m[1]!)).join('|');
    if (header !== HEADER) throw new Error(`聯準會 ${label} ${year} 年的表頭是「${header}」，格式可能已變更。`);
    for (const row of table.split('<tbody>')[1]?.match(/<tr[^>]*>[\s\S]*?<\/tr>/g) ?? []) {
      const cells = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => cellText(m[1]!));
      if (cells.length !== 4) throw new Error(`聯準會 ${label} ${year} 年有一列不是四格（${cells.length} 格），格式可能已變更。`);
      points.push(parseRow(year, cells, label));
    }
  }
  if (points.length === 0) throw new Error(`聯準會 ${label} 頁沒有解析出任何調整，格式可能已變更。`);
  return points;
};

export const parseUsPolicyRate = (pages: { html: string; label: string }[]): UsPolicyRatePoint[] => {
  const points = pages.flatMap((page) => parseOpenMarketPage(page.html, page.label));
  points.sort((a, b) => a.effectiveDate.getTime() - b.effectiveDate.getTime());
  for (let i = 1; i < points.length; i++) {
    if (points[i]!.effectiveDate.getTime() === points[i - 1]!.effectiveDate.getTime()) {
      throw new Error(`聯準會的頁面有兩列都是 ${points[i]!.effectiveDate.toISOString().slice(0, 10)}，不知道哪一列對。`);
    }
  }
  return points;
};
