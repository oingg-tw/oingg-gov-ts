# 隨程式部署的來源檔

平常每支匯入都直接向來源抓檔。放在這裡的是正式環境抓不到的，由人從台灣的網路下載、原封不動放進 repo。

## banking11828.csv

提供機關／金融監督管理委員會銀行局 [2025] [銀行辦理各項消費性貸款提前清償違約金收費標準 2025/09/30]
此開放資料依政府資料開放授權條款 (Open Government Data License) 進行公眾釋出，使用者於遵守本條款各項規定之前提下，得利用之。
政府資料開放授權條款：https://data.gov.tw/license

- 資料集：https://data.gov.tw/dataset/11828，2026-12-22 下載。
- 為什麼放這裡：`www.banking.gov.tw` 對 Cloud Run（新加坡機房）回 403，從台灣的網路抓是 200（使用者 2026-12-22 決定放進 repo、有新版再換）。
- 看有沒有新版（來源不定期更新，每季看一次）：下面兩個雜湊一樣就是沒有新版。不一樣就用下載的檔蓋掉、改上面的日期、跑測試，照平常的流程上線；
  上線後的下一個週二 03:21 匯入會寫進資料庫，要馬上生效就手動觸發 `bank-prepayment-penalty-weekly`。

```sh
curl -sS 'https://www.banking.gov.tw/webdowndoc?file=/stat/itopendata/banking11828.csv' | sha256sum
sha256sum data/banking11828.csv
```
