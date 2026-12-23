import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

export interface MonthlyLaborPensionFundReturnPoint {
  year: number; // 西元年
  month: number; // 1-12
  ytdReturnRatePercent: number; // 當年 1 月累計到這個月
  announcementDate: Date;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// 2026-12-23 用真實檔案核對過：2012-10 起、新到舊，年月是「26-Oct」。收益率是當年累計（每年 1 月重新算，12 月那列就是全年）。
export const parseMonthlyLaborPensionFundReturn = (csv: string): MonthlyLaborPensionFundReturnPoint[] => {
  const [head, ...rows] = parseCsv(csv);
  if (head?.join(',') !== '年月別,最近月份收益率,公告日期,備註,說明') throw new Error('勞動部勞退收益率的表頭欄位跟預期不符，格式可能已變更。');
  return rows.map(([period = '', rate, announced = '']) => {
    const label = `勞退新制收益率 ${period}`;
    const [, yy, name = ''] = /^(\d{2})-([A-Z][a-z]{2})$/.exec(period) ?? [];
    const [, y, m, d] = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(announced) ?? [];
    const year = 2000 + Number(yy);
    const month = MONTHS.indexOf(name) + 1;
    const announcementDate = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
    // 公告日一定在那個月結束之後三個月內：年、月哪個讀反了都會在這裡擋下來
    if (!month || !(announcementDate.getTime() >= Date.UTC(year, month, 1) && announcementDate.getTime() < Date.UTC(year, month + 3, 1))) {
      throw new Error(`${label}：無法解析的年月或公告日「${announced}」，來源格式可能已變更。`);
    }
    return { year, month, ytdReturnRatePercent: parseSourceNumber(rate, [], label)!, announcementDate };
  });
};
