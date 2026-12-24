import type { FundDailyNavPoint } from '@/domains/fundDailyNav/types';
import { parseSourceNumber } from '@/shared/parseSourceValue';

// 已用真實檔案核對過（2026-09-11）：UTF-8 with BOM、12 欄、無雙引號跳脫需求。
const HEADER = '日期,會員代號,公司名稱,基金統編,基金代號,基金名稱,基金淨值,漲跌,漲跌幅,類型代號,幣別,受益憑證代號';

export const parseFundDailyNav = (csv: string): FundDailyNavPoint[] => {
  const lines = csv.split(/\r?\n/).filter((line) => line.trim() !== '');

  if (lines[0] !== HEADER) {
    throw new Error('SITCA 每日淨值資料的表頭欄位跟預期不符，格式可能已變更。');
  }

  const points: FundDailyNavPoint[] = [];
  for (const line of lines.slice(1)) {
    const fields = line.split(',');
    if (fields.length !== 12) throw new Error(`SITCA 每日淨值有一列是 ${fields.length} 欄（預期 12），來源格式可能已變更：「${line.slice(0, 80)}」`);

    const dateRaw = fields[0] ?? '';
    const match = dateRaw.match(/^(\d{4})(\d{2})(\d{2})$/);
    if (!match) throw new Error(`SITCA 每日淨值：無法解析的日期「${dateRaw}」（預期西元 YYYYMMDD），來源格式可能已變更。`);

    const beneficiaryCode = (fields[11] ?? '').trim();
    if (beneficiaryCode === '') continue; // 沒有可靠唯一鍵的列跳過，不勉強拼一個假的鍵

    // 沒有淨值的兩種標記，對照公會網頁 IN2106 的註：「-」是受益權單位數為 0，「*」是已終止贖回、無須公告淨值（清算中）。
    const num = (raw: string | undefined, field: string) => parseSourceNumber(raw, ['', '-', '*'], `SITCA 每日淨值 ${dateRaw} ${beneficiaryCode} ${field}`);
    points.push({
      tradeDate: new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))),
      memberCode: fields[1] ?? '',
      companyName: fields[2] ?? '',
      fundTaxId: fields[3] ?? '',
      fundCode: fields[4] ?? '',
      fundName: fields[5] ?? '',
      navValue: num(fields[6], '基金淨值'),
      changeValue: num(fields[7], '漲跌'),
      changePercent: num(fields[8], '漲跌幅'),
      typeCode: fields[9] ?? '',
      currency: fields[10] ?? '',
      beneficiaryCode,
    });
  }

  return points;
};
