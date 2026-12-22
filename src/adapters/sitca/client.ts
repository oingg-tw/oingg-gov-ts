// 投信投顧公會(SITCA)在 data.gov.tw 登記的開放資料集，實際檔案掛在 sitca.org.tw，固定路徑 CSV
// 直連，無查詢式 API。跟 oingg-fundclear-ts（2026-09-11 跨服務對齊時還叫 oingg-sitca-ts）的分工是：
// 登記在 data.gov.tw 平台的正式開放資料集歸這裡（gov-ts），sitca.org.tw 上其他非 data.gov.tw 登記的
// WebForms 報表／FundClear 才是 oingg-fundclear-ts 的範疇。
//
// 不帶 www 的 `sitca.org.tw` 會 DNS 解析失敗（getaddrinfo ENOTFOUND），要用 `www.sitca.org.tw`。
// data.gov.tw 早期登記的是不帶 www 的網址，2026-12-21 查已經改成 www，跟這裡逐字相同。
//
// 兩份 CSV（境內基金基本資料、每日淨值）都已用真實檔案核對過：UTF-8 with BOM、無欄位內含逗號、
// 無雙引號跳脫需求，用簡單的 split(',') 就夠，不需要處理引號跳脫的 CSV parser。

export { fetchOpenDataCsv as fetchSitcaCsv } from '@/adapters/openData/client';
