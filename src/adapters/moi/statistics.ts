import { parseCsv } from '@/shared/parseCsv';

// 內政部統計查詢網。data.gov.tw 登記的下載檔停在 109 年 10 月，平臺備註寫明其他期別用這個網址、調整 ym 和 ymt 取得。
// 期別是民國年加兩碼月份，00 是整年；迄期可以寫未來，來源給到最新一期為止。
export const MOI_STATISTICS_URL = 'https://statis.moi.gov.tw/micst/webMain.aspx?sys=220&kind=21&type=1&cycle=41&outmode=12&utf=1&compmode=0&outkind=3';
export const MOI_NATIONAL_TOTAL = '區域別總計';

export interface MoiMonthlyRow {
  year: number; // 西元年
  month: number; // 1-12
  region: string; // MOI_NATIONAL_TOTAL 或縣市
  item: string; // 地區後面的分類，沒有就是空字串
  label: string; // 來源的整個列名，報錯用
  values: string[];
}

// 列名是「95年 1月/ 新北市/ 買賣」，一年份開頭另有全年（「95年/ …」）或今年累計（「115年 (1~10月)/ …」）的列，月資料加起來就是，不收。
export const parseMoiMonthlyRows = (csv: string, header: readonly string[]): MoiMonthlyRow[] => {
  const [head, ...rows] = parseCsv(csv);
  if (head?.join('|') !== header.join('|')) throw new Error(`內政部${header[0]}的表頭欄位跟預期不符，格式可能已變更。`);
  const monthly: MoiMonthlyRow[] = [];
  for (const [label = '', ...values] of rows) {
    const [period = '', region = '', item = ''] = label.split('/').map((x) => x.trim());
    const [, rocYear, month] = /^(\d{2,3})年 (\d{1,2})月$/.exec(period) ?? [];
    if (!rocYear && /^\d{2,3}年( \(\d+~\d+月\))?$/.test(period)) continue;
    if (!rocYear || !region || Number(month) < 1 || Number(month) > 12 || values.length !== header.length - 1) {
      throw new Error(`內政部${header[0]}有一列看不懂：「${label}」（${values.length} 欄），來源格式可能已變更。`);
    }
    monthly.push({ year: Number(rocYear) + 1911, month: Number(month), region, item, label, values });
  }
  return monthly;
};
