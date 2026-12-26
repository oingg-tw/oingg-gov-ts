# 隨程式部署的來源檔

平常每支匯入都直接向來源抓檔。放在這裡的是正式環境抓不到的，由人從台灣的網路下載、原封不動放進 repo。

## banking11828.csv

提供機關／金融監督管理委員會銀行局 [2025] [銀行辦理各項消費性貸款提前清償違約金收費標準 2025/09/30]
此開放資料依政府資料開放授權條款 (Open Government Data License) 進行公眾釋出，使用者於遵守本條款各項規定之前提下，得利用之。
政府資料開放授權條款：https://data.gov.tw/license

- 資料集：https://data.gov.tw/dataset/11828，2026-12-22 下載。
- 為什麼放這裡：`www.banking.gov.tw` 對 Cloud Run（新加坡機房）回 403，從台灣的網路抓是 200（使用者 2026-12-22 決定放進 repo、有新版再換）。
- 看有沒有新版（來源不定期更新，每季看一次）：下面兩個雜湊一樣就是沒有新版。不一樣就用下載的檔蓋掉、改上面的日期、跑測試；測試會列出房貸原文有改的銀行，重讀那幾家再改
  `src/domains/bankPrepaymentPenalty/mortgageTiers.ts`，然後照平常的流程上線；
  上線後用使用者帳號觸發一次匯入才會寫進資料庫（這裡的檔 2026-12-26 起不排程）。保險的觸發 `insurer-financial`；稅率的跟著每週那輪走。

```sh
curl -sS 'https://www.banking.gov.tw/webdowndoc?file=/stat/itopendata/banking11828.csv' | sha256sum
sha256sum data/banking11828.csv
```

```powershell
$env:CLOUDSDK_ACTIVE_CONFIG_NAME='default'
$token = gcloud auth print-identity-token
$secret = gcloud secrets versions access latest --secret=gov-task-secret --project=oingg-gov
Invoke-RestMethod -Method Post -Uri https://oingg-gov-ts-5i2shv7yca-as.a.run.app/api/ingest/bank-prepayment-penalty -Headers @{ Authorization = "Bearer $token"; 'X-Task-Secret' = $secret }
```

## insurer/

提供機關／金融監督管理委員會保險局 [2026] [保險公司財務報表摘要、產險業務概況、壽險業務概況 2026 年第 3 季]
此開放資料依政府資料開放授權條款 (Open Government Data License) 進行公眾釋出，使用者於遵守本條款各項規定之前提下，得利用之。
政府資料開放授權條款：https://data.gov.tw/license

- 資料集：https://data.gov.tw/dataset/7190 、https://data.gov.tw/dataset/7193 、https://data.gov.tw/dataset/7194 ，2026-12-26 下載。
- 為什麼放這裡：`ins-info.ib.gov.tw` 從 Cloud Run（新加坡機房）連線逾時，2026-12-26 試四次都一樣，從台灣的網路抓是 200。
- 固定資料，只到 2026 年第 3 季：使用者 2026-12-26 定，不再更新、不提醒，網站真的要用時再談怎麼更新。
- 網站頁尾寫「不得作為商業使用」，跟平臺登記的 GODL v1 不一致；放進收費功能之前要先弄清楚。

## tax/

提供機關／財政部賦稅署 [2025、2026] [遺產及贈與稅稅率及扣免稅金額、房屋稅稅率、地價稅稅率、土地增值稅稅率、契稅稅率]
此開放資料依政府資料開放授權條款 (Open Government Data License) 進行公眾釋出，使用者於遵守本條款各項規定之前提下，得利用之。
政府資料開放授權條款：https://data.gov.tw/license

- 資料集：檔名就是編號，https://data.gov.tw/dataset/133609 、135899、136321、136322、135901，2026-12-26 下載，去掉開頭的 BOM、換行改成 LF，內容沒有改。
- 為什麼放這裡：`www.dot.gov.tw/robots.txt` 寫 `Disallow: /download/`，這五個檔都在那底下。稅率幾年才改一次，不需要程式每週去抓。
- 固定資料：使用者 2026-12-26 定，留這一份，不再更新、不提醒。修法後要換檔時，房屋稅等四個檔的適用期間寫在表頭，要到
  `src/domains/annualIncomeTax/parser.ts` 補一段期間。
