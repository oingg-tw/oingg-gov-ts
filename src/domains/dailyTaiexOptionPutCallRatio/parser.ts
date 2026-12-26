import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber, parseYmdDate } from '@/shared/parseSourceValue';

export interface DailyTaiexOptionPutCallRatioPoint {
  tradeDate: Date;
  putVolumeContracts: number;
  callVolumeContracts: number;
  putCallVolumeRatioPercent: number;
  putOpenInterestContracts: number;
  callOpenInterestContracts: number;
  putCallOpenInterestRatioPercent: number;
}

// 2026-12-23 用真實檔案核對過：最近約一個月，一天一列；比率是賣權 ÷ 買權 × 100。
export const parseDailyTaiexOptionPutCallRatio = (csv: string): DailyTaiexOptionPutCallRatioPoint[] => {
  const [head, ...rows] = parseCsv(csv);
  if (head?.join(',') !== '日期,賣權成交量,買權成交量,買賣權成交量比率%,賣權未平倉量,買權未平倉量,買賣權未平倉量比率%') {
    throw new Error('期交所臺指選擇權 Put/Call 比的表頭欄位跟預期不符，格式可能已變更。');
  }
  return rows.map((r) => {
    const label = `臺指選擇權 Put/Call 比 ${r[0]}`;
    const tradeDate = parseYmdDate(r[0], label);
    if (!tradeDate) throw new Error(`${label}：缺日期，來源格式可能已變更。`);
    const n = (i: number) => parseSourceNumber(r[i], [], `${label} 第 ${i + 1} 欄`)!;
    return {
      tradeDate,
      putVolumeContracts: n(1),
      callVolumeContracts: n(2),
      putCallVolumeRatioPercent: n(3),
      putOpenInterestContracts: n(4),
      callOpenInterestContracts: n(5),
      putCallOpenInterestRatioPercent: n(6),
    };
  });
};
