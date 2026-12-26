import { fetchOpenDataCsv } from '@/adapters/openData/client';
import prisma from '@/adapters/prisma/index';
import { isReplay } from '@/shared/bronze';
import { latestDate } from '@/shared/ingestionRun';

// 期交所官方 OpenAPI（https://openapi.taifex.com.tw/swagger.json，data.gov.tw 登記備註列的介接網址），不用金鑰、沒有日期參數。
// 原本抓平臺登記的 www.taifex.com.tw/data_gov/taifex_open_data.asp，2026-12-25 起那個網站有真人驗證，程式一律 403，不要繞。
// 沒帶 Accept: text/csv 會回 JSON；端點不存在時是 302 到首頁，表頭檢查會擋下。
export const fetchTaifexCsv = (endpoint: string) => fetchOpenDataCsv(`https://openapi.taifex.com.tw/v1/${endpoint}`, 'utf-8', { Accept: 'text/csv' });

/**
 * 抓得到但期交所沒換檔時會回 200，看不出來，所以落後超過 3 個交易日就當失敗，讓告警寄信。
 * 交易日用央行每日匯率（2026-11-23～12-24 逐日跟期貨交易日相同），連假不會誤報；農曆年封關前銀行會多開兩天，所以不能更嚴。
 */
export const assertTaifexFresh = async (dates: Date[]): Promise<void> => {
  if (isReplay()) return;
  const latest = latestDate(dates);
  if (!latest) return; // 沒有資料列由 ingestSeries 擋
  const behind = await prisma.dailyUsdTwdRate.count({ where: { tradeDate: { gt: latest } } });
  if (behind > 3) throw new Error(`期交所 ${behind} 個交易日沒有換新資料，檔案裡最新的是 ${latest.toISOString().slice(0, 10)}。`);
};
