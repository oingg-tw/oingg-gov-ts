import { fetchOpenDataCsv } from '@/adapters/openData/client';

// 期交所官方 OpenAPI（https://openapi.taifex.com.tw/swagger.json，data.gov.tw 登記備註列的介接網址），不用金鑰、沒有日期參數。
// 原本抓平臺登記的 www.taifex.com.tw/data_gov/taifex_open_data.asp，2026-12-25 起那個網站有真人驗證，程式一律 403，不要繞。
// 沒帶 Accept: text/csv 會回 JSON；端點不存在時是 302 到首頁，表頭檢查會擋下。
export const fetchTaifexCsv = (endpoint: string) => fetchOpenDataCsv(`https://openapi.taifex.com.tw/v1/${endpoint}`, 'utf-8', { Accept: 'text/csv' });
