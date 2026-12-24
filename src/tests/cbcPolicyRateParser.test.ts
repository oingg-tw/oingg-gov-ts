import { describe, it, expect } from 'vitest';
import { addNewerFromPage, parseCbcPolicyRate, parseCbcPolicyRatePage } from '@/domains/cbcPolicyRate/parser';
import type { CbcApiResponse } from '@/adapters/cbc';
import { policyRateTable } from '@/adapters/cbc/policyRatePage';

// 欄位順序刻意跟真實回應（Discount / with / without）打亂，模擬 CBC 改版換欄位順序——parser 用名稱
// 比對就不受影響，用固定位置就會抓錯欄。
const buildResponse = (dataSets: unknown[]): CbcApiResponse => ({
  meta: {},
  data: {
    structure: {
      Table1: [
        { data: 'Accommodations without collateral' },
        { data: 'Some unrelated column' },
        { data: 'Discount' },
        { data: 'Accommodations with collateral' },
      ],
    },
    dataSets,
  },
});

describe('parseCbcPolicyRate', () => {
  it('parses a valid row into a point, mapping columns by name', () => {
    const points = parseCbcPolicyRate(buildResponse([['20240322', '4.250', '9.999', '2.000', '2.375']]));
    expect(points).toEqual([
      {
        effectiveDate: new Date(Date.UTC(2024, 2, 22)),
        discountRate: 2.0,
        collateralAccommodationRate: 2.375,
        unsecuredAccommodationRate: 4.25,
      },
    ]);
  });

  it('skips the whole row when any of the three rates is "-" (CBC missing-value marker)', () => {
    const points = parseCbcPolicyRate(buildResponse([['20240322', '4.250', '9.999', '2.000', '-']]));
    expect(points).toEqual([]);
  });

  it('skips rows with a period that is not YYYYMMDD', () => {
    const points = parseCbcPolicyRate(buildResponse([['2024M03', '4.250', '9.999', '2.000', '2.375']]));
    expect(points).toEqual([]);
  });

  it('throws when a rate is neither a number nor the "-" missing marker', () => {
    expect(() => parseCbcPolicyRate(buildResponse([['20240322', 'N/A', '9.999', '2.000', '2.375']]))).toThrow(/無法解析的數字「N\/A」/);
  });

  it('skips non-array rows without throwing', () => {
    const points = parseCbcPolicyRate(buildResponse([null, undefined, 'not-a-row']));
    expect(points).toEqual([]);
  });

  it('parses multiple rows, preserving order', () => {
    const points = parseCbcPolicyRate(
      buildResponse([
        ['20230324', '4.125', '9.999', '1.875', '2.250'],
        ['20240322', '4.250', '9.999', '2.000', '2.375'],
      ])
    );
    expect(points.map((p) => p.discountRate)).toEqual([1.875, 2.0]);
    expect(points.map((p) => p.effectiveDate.toISOString().slice(0, 10))).toEqual(['2023-03-24', '2024-03-22']);
  });

  it('throws when data.structure is missing (CBC response shape changed)', () => {
    const raw = { meta: {}, data: { dataSets: [] } } as unknown as CbcApiResponse;
    expect(() => parseCbcPolicyRate(raw)).toThrow(/data\.structure/);
  });

  it('throws when a required column cannot be found by name', () => {
    const raw: CbcApiResponse = {
      meta: {},
      data: { structure: { Table1: [{ data: 'Discount' }, { data: 'Accommodations with collateral' }] }, dataSets: [] },
    };
    expect(() => parseCbcPolicyRate(raw)).toThrow(/Accommodations without collateral/);
  });

  it('throws when data.dataSets is missing (CBC response shape changed)', () => {
    const raw = {
      meta: {},
      data: {
        structure: {
          Table1: [{ data: 'Discount' }, { data: 'Accommodations with collateral' }, { data: 'Accommodations without collateral' }],
        },
      },
    } as unknown as CbcApiResponse;
    expect(() => parseCbcPolicyRate(raw)).toThrow(/data\.dataSets/);
  });
});

// 2026-12-24 的真實頁面，只留表頭和前三列
const pageRow = (cells: string[]) =>
  `<tr>${['調整日期', '重貼現率', '擔保放款融通利率', '短期融通利率'].map((name, i) => `<td data-th="${name}"><span>${cells[i]}</span></td>`).join('\n')}</tr>`;
const buildPage = (...rows: string[][]) =>
  `<html><section><table class="rwd-table">
    <tr><th>調整日期</th><th>重貼現率</th><th>擔保放款融通利率</th><th>短期融通利率</th></tr>
    ${rows.map(pageRow).join('\n')}</table></section><em>2026-12-24</em></html>`;
const PAGE_ROWS = [
  ['2026/12/18', '2.125', '2.5', '4.375'],
  ['2024/3/22', '2', '2.375', '4.25'],
  ['2023/3/24', '1.875', '2.25', '4.125'],
];
const database = parseCbcPolicyRate(
  buildResponse([
    ['20221216', '4.000', '9.999', '1.750', '2.125'],
    ['20230324', '4.125', '9.999', '1.875', '2.250'],
    ['20240322', '4.250', '9.999', '2.000', '2.375'],
  ])
);

describe('央行「重貼現率」頁', () => {
  it('補上統計資料庫還沒有的調整，日期由舊到新', () => {
    const points = addNewerFromPage(database, parseCbcPolicyRatePage(buildPage(...PAGE_ROWS)));
    expect(points.map((p) => p.effectiveDate.toISOString().slice(0, 10))).toEqual(['2022-12-16', '2023-03-24', '2024-03-22', '2026-12-18']);
    expect(points.at(-1)).toMatchObject({ discountRate: 2.125, collateralAccommodationRate: 2.5, unsecuredAccommodationRate: 4.375 });
  });

  it('統計資料庫已經有的就不補，資料庫比網頁新也可以', () => {
    expect(addNewerFromPage(database, parseCbcPolicyRatePage(buildPage(PAGE_ROWS[2]!)))).toEqual(database);
  });

  it('重疊的日期數值不同、或網頁有而資料庫中間缺一筆，都丟錯', () => {
    expect(() => addNewerFromPage(database, parseCbcPolicyRatePage(buildPage(['2023/3/24', '1.875', '2.25', '4.5'])))).toThrow(/2023-03-24.*不一樣/);
    expect(() => addNewerFromPage(database, parseCbcPolicyRatePage(buildPage(['2023/6/16', '2', '2.375', '4.25'])))).toThrow(/2023-06-16.*不一樣/);
  });

  it('統計資料庫是空的就丟錯，不讓 force 只剩網頁那 20 筆', () => {
    expect(() => addNewerFromPage([], parseCbcPolicyRatePage(buildPage(...PAGE_ROWS)))).toThrow(/沒有任何一筆/);
  });

  it('表頭、日期、數字看不懂或沒有資料列都丟錯', () => {
    expect(() => parseCbcPolicyRatePage('<html>首頁</html>')).toThrow(/表頭/);
    expect(() => parseCbcPolicyRatePage(buildPage())).toThrow(/沒有任何一筆/);
    expect(() => parseCbcPolicyRatePage(buildPage(['115/12/18', '2.125', '2.5', '4.375']))).toThrow(/看不懂/);
    expect(() => parseCbcPolicyRatePage(buildPage(['2026/12/18', '', '2.5', '4.375']))).toThrow();
  });

  it('銅層比對只看表格，頁尾的更新日期變了不算新內容', () => {
    const page = buildPage(...PAGE_ROWS);
    expect(policyRateTable(Buffer.from(page))).toBe(policyRateTable(Buffer.from(page.replace('2026-12-24', '2026-12-25'))));
  });
});
