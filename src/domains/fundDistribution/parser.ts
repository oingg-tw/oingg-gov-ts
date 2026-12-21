import type { FundDistributionPoint } from '@/domains/fundDistribution/types';
import { parseSourceNumber, parseYmdDate } from '@/shared/parseSourceValue';

// 已用真實檔案核對過（2026-12-21，1,587 列）：UTF-8 with BOM、8 欄、沒有引號和欄內逗號，三個日期都是西元
// YYYYMMDD、沒有空值，(基金統編, 配息基準日) 沒有重複。
const HEADER = '基金類型,基金統編,基金名稱,配息幣別,配息基準日,除息日,收益分配發放日,每單位分派金額';

const requiredDate = (raw: string, field: string): Date => {
  const date = parseYmdDate(raw, field);
  if (!date) throw new Error(`${field}：來源是空的，這份檔案原本每列都有值，格式可能已變更。`);
  return date;
};

export const parseFundDistribution = (csv: string): FundDistributionPoint[] => {
  const lines = csv.split(/\r?\n/).filter((line) => line.trim() !== '');
  if (lines[0] !== HEADER) {
    throw new Error('SITCA 配息資料的表頭欄位跟預期不符，格式可能已變更。');
  }

  const points: FundDistributionPoint[] = [];
  const seen = new Set<string>();
  for (const line of lines.slice(1)) {
    const fields = line.split(',').map((f) => f.trim());
    if (fields.length !== 8) throw new Error(`SITCA 配息資料有一列是 ${fields.length} 欄（預期 8），來源格式可能已變更：「${line.slice(0, 80)}」`);
    const [fundTypeCode, fundTaxId, fundName, distributionCurrency, recordRaw, exRaw, paymentRaw, amountRaw] = fields as [
      string, string, string, string, string, string, string, string,
    ];
    if (!fundTaxId || !fundTypeCode || !fundName || !/^[A-Z]{3}$/.test(distributionCurrency)) {
      throw new Error(`SITCA 配息資料有一列缺基金統編、類型、名稱，或幣別不是三碼代碼：「${line.slice(0, 80)}」`);
    }
    const label = `SITCA 配息資料 ${fundTaxId} ${recordRaw}`;
    const key = `${fundTaxId}|${recordRaw}`;
    if (seen.has(key)) throw new Error(`${label}：同一檔基金同一個配息基準日出現兩列，來源格式可能已變更。`);
    seen.add(key);

    const amount = parseSourceNumber(amountRaw, [], `${label} 每單位分派金額`)!;
    if (amount < 0) throw new Error(`${label} 每單位分派金額是負數「${amountRaw}」，來源格式可能已變更。`);
    points.push({
      recordDate: requiredDate(recordRaw, `${label} 配息基準日`),
      fundTaxId,
      fundTypeCode,
      fundName,
      distributionCurrency,
      exDividendDate: requiredDate(exRaw, `${label} 除息日`),
      paymentDate: requiredDate(paymentRaw, `${label} 收益分配發放日`),
      cashDistributionPerUnit: amount,
    });
  }

  if (points.length === 0) throw new Error('SITCA 配息資料沒有任何一列，來源可能出錯。');
  return points;
};
