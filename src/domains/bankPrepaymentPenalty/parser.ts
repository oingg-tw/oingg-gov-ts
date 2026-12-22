import type { BankPrepaymentPenaltyPoint } from '@/domains/bankPrepaymentPenalty/types';
import { parseCsv } from '@/shared/parseCsv';
import { parseYmdDate } from '@/shared/parseSourceValue';

// 已用真實檔案核對過（2026-12-22，37 家）：UTF-8 with BOM、8 欄，條件文字有引號、欄內逗號和換行。
const HEADER = '序號,銀行,房貸,車貸,信貸,資料更新年,資料更新月,資料更新日';
const MIN_BANKS = 20; // 整批換掉表裡的舊內容，檔案只有一部分時不能照寫

/**
 * 來源整理表格時，一家銀行的多行文字會溢到下面幾列、蓋掉別家的內容：2025-09-30 版中國信託的房貸是三行，第二、三行原封不動
 * 出現在下面兩列國泰世華（只有「違約金。」）和台新。照存會把別家的違約金條件掛在這家銀行名下，所以認出來的存 null，
 * 來源修好後自動恢復。判斷：往上第 n 列同一欄的第 n+1 行跟這一格完全一樣。
 */
const dropSpilledCells = (column: string[]): (string | null)[] =>
  column.map((text, row) => (column.slice(0, row).some((above, i) => above.split('\n')[row - i]?.trim() === text) ? null : text));

export const parseBankPrepaymentPenalty = (csv: string): BankPrepaymentPenaltyPoint[] => {
  const [header, ...rows] = parseCsv(csv).map((row) => row.map((field) => field.replaceAll('\r\n', '\n').trim()));
  if (header?.join(',') !== HEADER) throw new Error('銀行局提前清償違約金的表頭欄位跟預期不符，格式可能已變更。');
  if (rows.length < MIN_BANKS) throw new Error(`銀行局提前清償違約金只有 ${rows.length} 家（預期至少 ${MIN_BANKS}），檔案可能不完整。`);
  for (const row of rows) {
    if (row.length !== 8 || row.some((field) => field === '')) {
      throw new Error(`銀行局提前清償違約金有一列欄數不對或有空格子，來源格式可能已變更：「${row.join(',').slice(0, 80)}」`);
    }
  }

  const [mortgage, autoLoan, personalLoan] = [2, 3, 4].map((i) => dropSpilledCells(rows.map((row) => row[i]!))) as [(string | null)[], (string | null)[], (string | null)[]];
  return rows.map((row, i) => {
    const bankName = row[1]!;
    if ([mortgage[i], autoLoan[i], personalLoan[i]].includes(null)) console.warn(`[prepayment-penalty] ${bankName} 有格子是別家銀行溢過來的文字，存 null`);
    return {
      bankName,
      mortgagePenaltyTerms: mortgage[i]!,
      autoLoanPenaltyTerms: autoLoan[i]!,
      personalLoanPenaltyTerms: personalLoan[i]!,
      dataDate: parseYmdDate(row.slice(5).join(''), `銀行局提前清償違約金 ${bankName} 資料更新日期`)!,
    };
  });
};
