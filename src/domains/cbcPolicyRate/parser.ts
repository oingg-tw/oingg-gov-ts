import type { CbcApiResponse } from '@/adapters/cbc';
import type { CbcPolicyRatePoint } from '@/domains/cbcPolicyRate/types';
import { parseSourceNumber, parseYmdDate } from '@/shared/parseSourceValue';

// 三個欄位在 data.structure 裡的顯示名稱（2026-09-21 用真實回應核對過）。注意日頻率版本 EG28D01en
// 的欄名跟月頻率 EG2AM01en 不一樣（月版是 "Discount rate"/"Interest rate on accommodations with
// coliateral"（原文就拼錯）/"CBRACM rate on accommodations with coliateral"），這裡只認日版的名稱。
// 用名稱比對找欄位索引而不寫死位置，理由同 govBondYield10y/parser.ts。
const COLUMN_NAMES = {
  discountRate: 'Discount',
  collateralAccommodationRate: 'Accommodations with collateral',
  unsecuredAccommodationRate: 'Accommodations without collateral',
} as const;

// data.dataSets 每一列是 [期間字串, 三個欄位的字串數值或 "-"]，期間字串格式如 "20240322"。
// 三個利率同日同步調整，實測 77 列全部三欄都有值；任一欄缺值（"-"）就整列跳過，非數字則丟錯，
// 不寫入部分欄位——這種列不符合「一次調整事件」的語意，寧可少一列也不要存半列。
export const parseCbcPolicyRate = (raw: CbcApiResponse): CbcPolicyRatePoint[] => {
  const tableKey = Object.keys(raw.data?.structure ?? {})[0];
  const columns = tableKey ? raw.data.structure[tableKey] : undefined;
  if (!columns) {
    throw new Error('CBC EG28D01en 回應缺少 data.structure，格式可能已變更。');
  }

  const indexOf = (name: string): number => {
    const idx = columns.findIndex((col) => col.data === name);
    if (idx === -1) {
      throw new Error(`CBC EG28D01en 回應的 data.structure 找不到欄位「${name}」，格式可能已變更。`);
    }
    return idx + 1; // +1：row[0] 是期間字串，不是資料欄
  };
  const discountIdx = indexOf(COLUMN_NAMES.discountRate);
  const collateralIdx = indexOf(COLUMN_NAMES.collateralAccommodationRate);
  const unsecuredIdx = indexOf(COLUMN_NAMES.unsecuredAccommodationRate);

  const rows = raw.data?.dataSets;
  if (!Array.isArray(rows)) {
    throw new Error('CBC EG28D01en 回應缺少 data.dataSets，格式可能已變更。');
  }

  const points: CbcPolicyRatePoint[] = [];
  for (const row of rows) {
    if (!Array.isArray(row)) continue;

    const period = row[0];
    if (typeof period !== 'string') continue;

    const match = period.match(/^(\d{4})(\d{2})(\d{2})$/);
    if (!match) continue;

    const toNumber = (idx: number) => parseSourceNumber(row[idx], ['-'], `CBC EG28D01en ${period} 第 ${idx} 欄`);
    const discountRate = toNumber(discountIdx);
    const collateralAccommodationRate = toNumber(collateralIdx);
    const unsecuredAccommodationRate = toNumber(unsecuredIdx);
    if (discountRate === null || collateralAccommodationRate === null || unsecuredAccommodationRate === null) continue;

    points.push({
      effectiveDate: new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))),
      discountRate,
      collateralAccommodationRate,
      unsecuredAccommodationRate,
    });
  }

  return points;
};

const PAGE_HEADER = '調整日期|重貼現率|擔保放款融通利率|短期融通利率';
const PAGE_LABEL = '央行「重貼現率」頁';

const cellsOf = (row: string, tag: 'th' | 'td'): string[] =>
  [...row.matchAll(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'g'))].map((m) => m[1]!.replace(/<[^>]+>/g, '').trim());

// 網頁表格（見 adapters/cbc/policyRatePage.ts），日期是西元 2026/12/18。看不懂的一律丟錯。
export const parseCbcPolicyRatePage = (html: string): CbcPolicyRatePoint[] => {
  const [header = '', ...rows] = html.match(/<tr[^>]*>[\s\S]*?<\/tr>/g) ?? [];
  if (cellsOf(header, 'th').join('|') !== PAGE_HEADER) throw new Error(`${PAGE_LABEL}的表頭跟預期不符，格式可能已變更。`);
  if (rows.length === 0) throw new Error(`${PAGE_LABEL}沒有任何一筆調整，格式可能已變更。`);
  return rows.map((row) => {
    const cells = cellsOf(row, 'td');
    const date = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(cells[0] ?? '');
    if (!date || cells.length !== 4) throw new Error(`${PAGE_LABEL}有一列看不懂（「${cells.join('|')}」），格式可能已變更。`);
    const effectiveDate = parseYmdDate(`${date[1]}${date[2]!.padStart(2, '0')}${date[3]!.padStart(2, '0')}`, `${PAGE_LABEL} 調整日期`)!;
    const [discountRate, collateralAccommodationRate, unsecuredAccommodationRate] = cells
      .slice(1)
      .map((cell) => parseSourceNumber(cell, [], `${PAGE_LABEL} ${cells[0]}`)!) as [number, number, number];
    return { effectiveDate, discountRate, collateralAccommodationRate, unsecuredAccommodationRate };
  });
};

// 統計資料庫為主，網頁只補比它新的調整。日期重疊的要逐筆相同，不同就丟錯：其中一邊寫錯了，要人看過才知道信哪個。
export const addNewerFromPage = (database: CbcPolicyRatePoint[], page: CbcPolicyRatePoint[]): CbcPolicyRatePoint[] => {
  if (database.length === 0) throw new Error('央行統計資料庫（EG28D01en）沒有任何一筆調整，格式可能已變更。');
  const byDate = new Map(database.map((p) => [p.effectiveDate.getTime(), p]));
  const latest = Math.max(...byDate.keys());
  const newer = page.filter((p) => p.effectiveDate.getTime() > latest);
  for (const p of page) {
    if (newer.includes(p)) continue;
    const same = byDate.get(p.effectiveDate.getTime());
    if (
      same?.discountRate !== p.discountRate ||
      same.collateralAccommodationRate !== p.collateralAccommodationRate ||
      same.unsecuredAccommodationRate !== p.unsecuredAccommodationRate
    ) {
      throw new Error(`央行 ${p.effectiveDate.toISOString().slice(0, 10)} 的政策利率，網頁和統計資料庫（EG28D01en）不一樣，要人工確認。`);
    }
  }
  return [...database, ...newer.reverse()]; // 網頁由新到舊
};
