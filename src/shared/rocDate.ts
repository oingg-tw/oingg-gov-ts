/** 民國年月日 → UTC 午夜。日給 0 是上個月最後一天，所以 rocDate(100, 13, 0) 是民國 100 年 12 月 31 日。 */
export const rocDate = (rocYear: number | string, month: number | string, day: number | string): Date =>
  new Date(Date.UTC(Number(rocYear) + 1911, Number(month) - 1, Number(day)));

/** 民國年月的最後一天。 */
export const rocMonthEnd = (rocYear: number | string, month: number | string): Date => rocDate(rocYear, Number(month) + 1, 0);
