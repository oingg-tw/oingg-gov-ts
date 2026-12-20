import type { QuarterlyUsGnpDeflatorPoint } from '@/domains/quarterlyUsGnpDeflator/types';
import { parseSourceNumber } from '@/shared/parseSourceValue';

// BEA NIPA Table 1.1.9（Implicit Price Deflators for GDP）第 27 行 Gross national product，BEA 序列代碼 A001RD，
// 就是 FRED 的 GNPDEF。2026-12-21 核過：1947Q1～2026Q3 共 319 季，跟 FRED 時期存進 PRD 的值逐季相同。
export const NIPA_TABLE_LIST_ID = '13'; // iTable 裡 Table 1.1.9 的編號
export const FIRST_YEAR = 1947;
const TITLE = 'Table 1.1.9. Implicit Price Deflators for Gross Domestic Product';
const GNP_LINE = '27';
const GNP_LABEL = 'Gross national product';
// BEA 的「沒有這個值」。每季初估（advance estimate）不發布 GNP，那一個月最新一季會是這個。
const NOT_AVAILABLE = '---';

// GetSteps 的回應是 JSON 裡再包兩層 JSON 字串（PromtData、Table），照 iTable 網頁的拆法拆。
const extractTable = (json: string): { Title: string; Sub_Title: string; Data_Rows: { CV: string }[][] } => {
  const step = (JSON.parse(json).Steps ?? []).find((s: { Number: number }) => s.Number === 3);
  const prompt = step?.Prompts?.find((p: { Name: string }) => p.Name === 'TheTable');
  if (!prompt) throw new Error('BEA iTable 回應裡找不到第 3 步的 TheTable，格式可能已變更。');
  return JSON.parse(JSON.parse(prompt.PromtData).Table);
};

// 前兩列是表頭（年、Q1～Q4），之後每列是 [行號, 名稱, 各季的值]。每次匯入整批重建，所以表名、基期、行號、
// 季別順序不對都丟錯；`---` 只能出現在最後幾季（還沒發布），中間缺一季也丟錯，不讓表少掉一段。
export const parseQuarterlyUsGnpDeflator = (json: string): QuarterlyUsGnpDeflatorPoint[] => {
  const table = extractTable(json);
  if (table.Title !== TITLE || !table.Sub_Title.includes('2017=100')) {
    throw new Error(`BEA 表頭不符（收到「${table.Title}」「${table.Sub_Title}」），表或基期可能已變更。`);
  }
  const [years = [], quarters = [], ...rows] = table.Data_Rows.map((row) => row.map((cell) => cell.CV.trim()));
  const gnp = rows.filter((row) => row[0] === GNP_LINE);
  if (gnp.length !== 1 || gnp[0]![1] !== GNP_LABEL) {
    throw new Error(`BEA Table 1.1.9 第 ${GNP_LINE} 行不是「${GNP_LABEL}」，行號可能已變更。`);
  }

  const points: QuarterlyUsGnpDeflatorPoint[] = [];
  let expected = { year: FIRST_YEAR, quarter: 1 };
  let ended = false;
  for (let col = 2; col < years.length; col++) {
    const year = Number(years[col]);
    const quarter = Number(/^Q([1-4])$/.exec(quarters[col] ?? '')?.[1]);
    if (year !== expected.year || quarter !== expected.quarter) {
      throw new Error(`BEA Table 1.1.9 第 ${col + 1} 欄是「${years[col]} ${quarters[col]}」，預期 ${expected.year}Q${expected.quarter}，季別順序可能已變更。`);
    }
    expected = quarter === 4 ? { year: year + 1, quarter: 1 } : { year, quarter: quarter + 1 };
    const raw = gnp[0]![col];
    if (raw === NOT_AVAILABLE) {
      ended = true;
      continue;
    }
    if (ended) throw new Error(`BEA GNP 平減指數在 ${year}Q${quarter} 之前有一季是「${NOT_AVAILABLE}」，中間缺值。`);
    points.push({ year, quarter, indexValue: parseSourceNumber(raw, [], `BEA GNP 平減指數 ${year}Q${quarter}`)! });
  }
  if (points.length === 0) throw new Error('BEA GNP 平減指數沒有解析出任何季別，來源可能回了空表。');
  return points;
};
