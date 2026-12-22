import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber, parseYmdDate } from '@/shared/parseSourceValue';

export interface DailyUsTreasuryYield10yPoint {
  tradeDate: Date;
  yieldRatePercent: number; // 年息百分比
}

// 2026-12-22 用真實檔案核對過：一天一列、一個天期一欄。天期會增加（2022 年加 4 個月、2025 年加 1.5 個月），所以照欄名取 10 Yr。
export const parseDailyUsTreasuryYield10y = (csv: string): DailyUsTreasuryYield10yPoint[] => {
  const [head = [], ...rows] = parseCsv(csv);
  const at = head.indexOf('10 Yr');
  if (head[0] !== 'Date' || at < 0) throw new Error('美國財政部殖利率曲線的表頭欄位跟預期不符，格式可能已變更。');
  return rows
    .filter((row) => row.slice(1).some((cell) => cell.trim() !== '')) // 整列空白是債市休市（目前只有 2010-10-11）
    .map((row) => {
      const [month, day, year] = (row[0] ?? '').split('/');
      const tradeDate = parseYmdDate(`${year}${month}${day}`, '美國財政部殖利率曲線的日期')!;
      return { tradeDate, yieldRatePercent: parseSourceNumber(row[at], [], `美國 10 年期公債殖利率 ${row[0]}`)! };
    });
};
