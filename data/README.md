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

## insurer/

提供機關／金融監督管理委員會保險局 [2026] [保險公司財務報表摘要、產險業務概況、壽險業務概況 2026 年第 3 季]
此開放資料依政府資料開放授權條款 (Open Government Data License) 進行公眾釋出，使用者於遵守本條款各項規定之前提下，得利用之。
政府資料開放授權條款：https://data.gov.tw/license

- 資料集：https://data.gov.tw/dataset/7190 、https://data.gov.tw/dataset/7193 、https://data.gov.tw/dataset/7194 ，2026-12-26 下載。
- 為什麼放這裡：`ins-info.ib.gov.tw` 從 Cloud Run（新加坡機房）連線逾時，2026-12-26 試四次都一樣，從台灣的網路抓是 200。
- 每家公司只有最新一季，漏掉一季就要去觀測站網頁一季一季查。每季看一次，跟上面的檔一起看：重新下載、跑測試，照平常的流程上線，再手動觸發 `insurer-financial-weekly`。
  最新一季過了八個月還沒換，匯入會失敗並告警。

```sh
for f in json-06021011 json-07010801 json-07011010; do curl -sS "https://ins-info.ib.gov.tw/opendata/$f.aspx" -o "data/insurer/$f.json"; done
git diff --stat data/insurer
```

## tax/

提供機關／財政部賦稅署 [2025、2026] [遺產及贈與稅稅率及扣免稅金額、房屋稅稅率、地價稅稅率、土地增值稅稅率、契稅稅率]
此開放資料依政府資料開放授權條款 (Open Government Data License) 進行公眾釋出，使用者於遵守本條款各項規定之前提下，得利用之。
政府資料開放授權條款：https://data.gov.tw/license

- 資料集：檔名就是編號，https://data.gov.tw/dataset/133609 、135899、136321、136322、135901，2026-12-26 下載，去掉開頭的 BOM、換行改成 LF，內容沒有改。
- 為什麼放這裡：`www.dot.gov.tw/robots.txt` 寫 `Disallow: /download/`，這五個檔都在那底下。稅率幾年才改一次，不需要程式每週去抓。
- 跟上面的檔一起，每季看一次資料集頁面的更新日期。有更新就由人下載、蓋掉、跑測試；房屋稅等四個檔的適用期間寫在表頭，修法後表頭會變，
  解析會丟錯，要到 `src/domains/annualIncomeTax/parser.ts` 補一段期間。
