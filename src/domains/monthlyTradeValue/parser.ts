import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

export type TradeFlow = 'export' | 'import';
export type CommodityLevel = 'total' | 'section' | 'chapter' | 'other';

export interface MonthlyTradeValuePoint {
  year: number; // 西元年
  month: number; // 1-12
  tradeFlow: TradeFlow;
  commodityLevel: CommodityLevel;
  commodityCode: string; // 類 01～21；章是 HS 前兩碼 01～97（沒有 77）；total、other
  commodityName: string; // 來源原文，去掉編號
  amountThousandUsd: number;
}

type Column = Pick<MonthlyTradeValuePoint, 'tradeFlow' | 'commodityLevel' | 'commodityCode' | 'commodityName'>;

const FLOWS: Record<string, TradeFlow> = { 出口: 'export', 進口: 'import' };
const DIGITS = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
// 第一類～第二十一類
const SECTION_NUMBERS = [...DIGITS, ...DIGITS.map((d) => (d === '十' ? '二十' : `十${d}`)), '二十一'];
const COLUMNS_PER_FLOW: Record<CommodityLevel, number> = { total: 1, section: 21, chapter: 96, other: 1 };

const parseColumn = (header: string): Column => {
  const [, flow = '', name = ''] = /^按美元計算\(千美元\)\/ (出口|進口)\/ (.+)$/.exec(header) ?? [];
  const tradeFlow = FLOWS[flow];
  if (!tradeFlow) throw new Error(`財政部進出口按貨品分的欄名看不懂：「${header.slice(0, 60)}」，來源格式可能已變更。`);
  if (name === '總計') return { tradeFlow, commodityLevel: 'total', commodityCode: 'total', commodityName: name };
  if (name === '其他') return { tradeFlow, commodityLevel: 'other', commodityCode: 'other', commodityName: name };
  const [, sectionNumber = '', sectionName = ''] = /^第([一二三四五六七八九十]+)類\s*(.+)$/.exec(name) ?? [];
  const section = SECTION_NUMBERS.indexOf(sectionNumber) + 1;
  if (section > 0) return { tradeFlow, commodityLevel: 'section', commodityCode: String(section).padStart(2, '0'), commodityName: sectionName };
  const [, chapter, chapterName = ''] = /^([０-９]{2})、(.+)$/.exec(name) ?? [];
  if (chapter) return { tradeFlow, commodityLevel: 'chapter', commodityCode: chapter.normalize('NFKC'), commodityName: chapterName };
  throw new Error(`財政部進出口按貨品分有沒看過的貨品：「${name.slice(0, 60)}」，來源格式可能已變更。`);
};

// n 個各自四捨五入的數字，加總跟合計最多差 (n + 1) / 2
const addsUp = (parts: number[], total: number): boolean => Math.abs(parts.reduce((a, b) => a + b, 0) - total) <= (parts.length + 1) / 2;

// 2026-12-26 用真實檔案核對過：一列一個月、一欄一個（流向, 貨品），類的後面接它的章。「－」是當月沒有進出口，存 0（15 格，加總都對得上）。
// 每年另有一列全年（今年是累計），月資料加起來就是，不收。
export const parseMonthlyTradeValue = (csv: string): MonthlyTradeValuePoint[] => {
  const [head = [], ...rows] = parseCsv(csv);
  const columns = head.slice(1).map(parseColumn);
  for (const flow of Object.values(FLOWS)) {
    for (const [level, expected] of Object.entries(COLUMNS_PER_FLOW)) {
      const codes = new Set(columns.filter((c) => c.tradeFlow === flow && c.commodityLevel === level).map((c) => c.commodityCode));
      if (codes.size !== expected) throw new Error(`財政部進出口按貨品分的 ${flow} ${level} 有 ${codes.size} 種，預期 ${expected} 種，分類可能已改版。`);
    }
  }

  return rows.flatMap(([period = '', ...values]) => {
    if (/^\d{2,3}年( \(\d+~\d+月\))?$/.test(period)) return [];
    const [, rocYear, month] = /^(\d{2,3})年 (\d{1,2})月$/.exec(period) ?? [];
    if (!rocYear || Number(month) < 1 || Number(month) > 12 || values.length !== columns.length) {
      throw new Error(`財政部進出口按貨品分有一列看不懂：「${period}」（${values.length} 欄），來源格式可能已變更。`);
    }
    const points = columns.map((column, i) => ({
      year: Number(rocYear) + 1911,
      month: Number(month),
      ...column,
      amountThousandUsd: parseSourceNumber(values[i], ['－'], `進出口貿易值 ${period} ${column.tradeFlow} ${column.commodityLevel} ${column.commodityCode}`) ?? 0,
    }));
    assertTotals(points, period);
    return points;
  });
};

// 每個流向：類加「其他」要等於總計，類的各章加總要等於類。欄位錯位或少欄時會對不上。
const assertTotals = (points: MonthlyTradeValuePoint[], period: string): void => {
  for (const flow of Object.values(FLOWS)) {
    const own = points.filter((p) => p.tradeFlow === flow);
    const amounts = (level: CommodityLevel) => own.filter((p) => p.commodityLevel === level).map((p) => p.amountThousandUsd);
    if (!addsUp([...amounts('section'), ...amounts('other')], amounts('total')[0]!)) {
      throw new Error(`財政部進出口按貨品分 ${period} ${flow}：各類加總不等於總計，欄位可能錯位。`);
    }
    own.forEach((section, i) => {
      if (section.commodityLevel !== 'section') return;
      const next = own.findIndex((p, j) => j > i && p.commodityLevel !== 'chapter');
      const chapters = own.slice(i + 1, next === -1 ? undefined : next).map((p) => p.amountThousandUsd);
      if (!addsUp(chapters, section.amountThousandUsd)) {
        throw new Error(`財政部進出口按貨品分 ${period} ${flow} 第 ${section.commodityCode} 類：各章加總不等於類，欄位可能錯位。`);
      }
    });
  }
};
