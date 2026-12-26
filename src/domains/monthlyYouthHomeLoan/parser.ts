import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

export interface MonthlyYouthHomeLoanPoint {
  year: number; // 西元年
  month: number; // 1-12
  bankName: string;
  appliedCount: number; // 本月受理戶數
  appliedAmountMillionNtd: number; // 百萬元；來源是億元
  cumulativeAppliedCount: number;
  cumulativeAppliedAmountMillionNtd: number;
  disbursedCount: number; // 本月撥貸戶數
  disbursedAmountMillionNtd: number;
  cumulativeDisbursedCount: number;
  cumulativeDisbursedAmountMillionNtd: number;
}

const LOAN = '青年安心成家貸款';
const HEADER = [
  '項次',
  '資料所屬年度',
  '資料所屬月份',
  '銀行名稱',
  `${LOAN}_受理情形_本月_戶數`,
  `${LOAN}_受理情形_本月_金額(新臺幣億元)`,
  `${LOAN}_受理情形__本月止累計_戶數（1）`,
  `${LOAN}_受理情形_本月止累計_金額(新臺幣億元)（2）`,
  `${LOAN}_撥貸情形_本月_戶數`,
  `${LOAN}_撥貸情形_本月_金額(新臺幣億元)`,
  `${LOAN}_撥貸情形_本月止累計_戶數（3）`,
  `${LOAN}_撥貸情形_本月止累計_金額(新臺幣億元)（4）`,
  `${LOAN}_撥貸占受理比率_本月止累計_戶數_%(3)/(1)`,
  `${LOAN}_撥貸占受理比率_本月止累計_金額_%(4)/(2)`,
].join(',');

// 2026-12-26 用真實檔案核對過：只有最新一個月，八家公股銀行（金控）一家一列。比率算得出來，不收。
// 來源的臺灣中小企業銀行累計受理（874 戶）比累計撥貸（47,604 戶）少很多，明顯是來源填錯，照原樣存。
export const parseMonthlyYouthHomeLoan = (csv: string): MonthlyYouthHomeLoanPoint[] => {
  const [head, ...rows] = parseCsv(csv);
  if (head?.map((h) => h.trim()).join(',') !== HEADER) throw new Error('青年安心成家貸款的表頭欄位跟預期不符，格式可能已變更。');
  return rows.map((row) => {
    const [, rocYear = '', month = '', bankName = ''] = row.map((v) => v.trim());
    const label = `青年安心成家貸款 ${rocYear}-${month} ${bankName}`;
    if (row.length !== 14 || !/^\d{3}$/.test(rocYear) || !/^(0?[1-9]|1[0-2])$/.test(month) || !bankName) {
      throw new Error(`${label}：欄數、年月或銀行名稱跟預期不符，來源格式可能已變更。`);
    }
    const n = (i: number) => parseSourceNumber(row[i], [], `${label} 第 ${i + 1} 欄`)!;
    const millions = (i: number) => Math.round(n(i) * 100); // 億元最多兩位小數，乘完是整數
    return {
      year: Number(rocYear) + 1911,
      month: Number(month),
      bankName,
      appliedCount: n(4),
      appliedAmountMillionNtd: millions(5),
      cumulativeAppliedCount: n(6),
      cumulativeAppliedAmountMillionNtd: millions(7),
      disbursedCount: n(8),
      disbursedAmountMillionNtd: millions(9),
      cumulativeDisbursedCount: n(10),
      cumulativeDisbursedAmountMillionNtd: millions(11),
    };
  });
};

/** 來源只有最新一個月，停更卻照樣回 200 會安靜地缺月份。平常約晚一個月，超過四個月沒有新月份就當成失敗，走排程失敗的告警。 */
export const assertRecent = (points: MonthlyYouthHomeLoanPoint[], now: Date): void => {
  const latest = Math.max(...points.map((p) => p.year * 12 + p.month - 1));
  const months = now.getUTCFullYear() * 12 + now.getUTCMonth() - latest;
  if (months > 4) throw new Error(`青年安心成家貸款最新一期是 ${Math.floor(latest / 12)}-${(latest % 12) + 1}，已經 ${months} 個月沒有更新，來源可能停更。`);
};
