/**
 * Cloud Scheduler 的「意圖排程表」，唯一依據：改排程改這裡，再跑 scripts/reconcileScheduler.ts，
 * 不要手動 `gcloud scheduler jobs update`。reconcile 不會刪 job，拿掉或改名後舊的要手動刪。
 *
 * 排程的原則：
 * - **小檔案週一到週六每天抓，不對齊發布日**（使用者 2026-10-30 核准）。一個月只抓一次的話，來源晚發布或那次
 *   失敗就整整晚一個月（CPI 2026-10-10 主計總處回 502、景氣指標 10-28 國發會還沒換檔）。值沒變不會寫進資料庫。
 *   2026-12-22 以後加的月更來源，和更久才更新一次的，每週或每月抓一次就夠。
 * - **週日不抓、週六照抓**（使用者 2026-11-14 定）：週五晚上才出來的資料，週六清晨就要進來；週六清晨到週一清晨
 *   這些來源不會發布。
 * - **一分鐘一支、連著排、避開整點**：同一個來源整點被打偶爾慢到逾時；Neon 每次被叫醒至少醒 5 分鐘，連著排才不會
 *   整段醒著等下一支（2026-12-19 從每 5 分鐘一支改過來）。
 * - **時間不同的不合併**（使用者 2026-12-09 定），不為了省排程的錢去湊時間。
 *
 * 平常每支都在 30 秒內完成，attemptDeadline 用 180 秒；來源卡住時 shared/bronze.ts 的 40 秒逾時會先放棄。
 */
export interface SchedulerJobConfig {
  name: string;
  path: string;
  schedule: string;
}

export const schedulerConfig = {
  // 一定要明確指定 project：多個 oingg session 共用同一份 gcloud 設定，active project 會被別的
  // session 切走（2026-09-29 實測被切到 oingg-bff，這支腳本當場失敗）。沒有這一行的話腳本會跟著
  // 環境跑，最壞情況是把 job 建到別人的專案裡。
  project: 'oingg-gov',
  region: 'asia-southeast1',
  serviceUrl: 'https://oingg-gov-ts-5i2shv7yca-as.a.run.app',
  serviceAccount: 'gov-scheduler-invoker@oingg-gov.iam.gserviceaccount.com',
  taskSecretName: 'gov-task-secret', // 跟 cloudbuild.yaml --set-secrets 用的同一個 Secret Manager secret
  defaults: {
    timeZone: 'Asia/Taipei',
    // 失敗後每 10 分鐘重試一次、最多 3 次，各後台同一套（使用者 2026-12-26 定，oingg-admin-vue docs/排程重試規則.md）：等待時程式沒開，不花錢。
    // 次數和間隔跟告警「4 次都失敗才寄」綁在一起（scripts/alert-policy-scheduler-attempt-failures.json 的 thresholdValue、alignmentPeriod），改了要一起改
    maxRetryAttempts: 3,
    minBackoff: '600s',
    maxBackoff: '600s',
    attemptDeadline: '180s',
  },
  jobs: [
    // 集保的 TAIBIR 短期票券利率（使用者 2026-12-26 決定收），每個交易日更新，來源只留 30 個交易日。
    { name: 'daily-taibir-rate-daily', path: '/api/ingest/daily-taibir-rate', schedule: '1 3 * * 1-6' },
    // 央行統計資料庫（cpx.cbc.gov.tw）——月報系列（公債殖利率、貨幣總計數、匯率）都是隨《金融統計
    // 月報》在每月 25 日前後一起更新上個月的資料；匯率雖是日資料但也是這個節奏批次補上（見
    // dailyUsdTwdRate/route.ts）。週一到週六打，月報哪天出來隔天清晨就進來。cbc-policy-rate 是利率調整事件，
    // 要疊在股價上看，理監事會在 3/6/9/12 月中下旬開，所以也天天抓。
    { name: 'gov-bond-yield-10y-daily', path: '/api/ingest/gov-bond-yield-10y', schedule: '2 3 * * 1-6' },
    { name: 'five-major-bank-rate-daily', path: '/api/ingest/five-major-bank-rate', schedule: '12 3 * * 1-6' },
    { name: 'monthly-monetary-aggregate-daily', path: '/api/ingest/monthly-monetary-aggregate', schedule: '8 3 * * 1-6' },
    { name: 'daily-usd-twd-rate-daily', path: '/api/ingest/daily-usd-twd-rate', schedule: '9 3 * * 1-6' },
    { name: 'monthly-stock-market-summary-daily', path: '/api/ingest/monthly-stock-market-summary', schedule: '11 3 * * 1-6' },
    { name: 'cbc-policy-rate-daily', path: '/api/ingest/cbc-policy-rate', schedule: '14 3 * * 1-6' },
    // 貨幣市場利率（EG41M01en）2026-11-23 加：網頁前端用商業本票等短期利率跟十年期公債算長短天期利差。同屬月報系列，
    // 節奏同上。
    { name: 'monthly-money-market-rate-daily', path: '/api/ingest/monthly-money-market-rate', schedule: '7 3 * * 1-6' },
    // 美國政策利率跟 cbc-policy-rate 一樣週一到週六都跑：FOMC 一年只開 8 次，但決議當天就該反映，
    // 而聯準會那兩頁都很小。
    { name: 'us-policy-rate-daily', path: '/api/ingest/us-policy-rate', schedule: '15 3 * * 1-6' },
    // 歐洲央行，同樣週一到週六都跑：ECB 管理委員會一年約 8 次貨幣政策會議，決議當天（台北時間晚上）
    // 公布，隔天清晨抓到。四支序列都是小檔案。
    { name: 'ecb-policy-rate-daily', path: '/api/ingest/ecb-policy-rate', schedule: '16 3 * * 1-6' },
    // BEA（美國經濟分析局）每月底發布/修正 GDP；這支每次整批重建（見 quarterlyUsGnpDeflator/service.ts），
    // 所以修正值自然進來。
    { name: 'quarterly-us-gnp-deflator-daily', path: '/api/ingest/quarterly-us-gnp-deflator', schedule: '10 3 * * 1-6' },
    // 主計總處固定路徑 XML（ws.dgbas.gov.tw）
    { name: 'monthly-cpi-daily', path: '/api/ingest/monthly-cpi', schedule: '3 3 * * 1-6' },
    { name: 'monthly-unemployment-rate-daily', path: '/api/ingest/monthly-unemployment-rate', schedule: '4 3 * * 1-6' },
    { name: 'quarterly-gdp-daily', path: '/api/ingest/quarterly-gdp', schedule: '5 3 * * 1-6' },
    // GDP 依支出分（名目、連鎖實質、平減指數）2026-11-23 加：網頁前端的 GDP 頁要各項目的實質成長率。跟上面那支同時發布。
    { name: 'quarterly-gdp-expenditure-daily', path: '/api/ingest/quarterly-gdp-expenditure', schedule: '13 3 * * 1-6' },
    // 國發會景氣指標 ZIP（ws.ndc.gov.tw），官方每月 27 日發布新聞稿，但開放資料檔會晚一點才換
    // （2026-10-28 清晨抓到的還是舊檔）。
    { name: 'monthly-business-cycle-indicator-daily', path: '/api/ingest/monthly-business-cycle-indicator', schedule: '6 3 * * 1-6' },
    // 歷次景氣循環峰谷日期：不定期更新（國發會認定轉折點才補，幾年一次），十幾列。2026-11-12 使用者核准從每天
    // 改成每月 1 日：10/31 起每天抓 12 次都沒變，數據中台晚一個月拿到也沒差。
    { name: 'business-cycle-reference-date-monthly', path: '/api/ingest/business-cycle-reference-date', schedule: '18 3 1 * *' },
    // 投信投顧公會 CSV（www.sitca.org.tw）。2026-11-12 網頁前端請保留這兩份：analysis-ts 退役後目前沒人讀，
    // 但網站之後可能支援境內基金（持股、觀察清單），估值要用每日淨值。nav.csv 只有最近 2 個交易日、基本資料是
    // 固定網址的當月快照，漏抓都補不回來；盤點「沒人讀就停」時不要停這兩支。
    //
    // nav.csv 晚間陸續發布，是 2 個交易日的滾動窗口：22:02 抓到當天先出的部分，隔天那次補齊。週末照跑是因為
    // 「25 小時沒有成功」的告警拉不長，停了每個週末都會誤報（見 README 的 Alerting）。
    { name: 'fund-basic-info-weekly', path: '/api/ingest/fund-basic-info', schedule: '17 3 * * 2' },
    { name: 'fund-daily-nav-daily', path: '/api/ingest/fund-daily-nav', schedule: '2 22 * * *' },
    // 配息資料（160547，2026-12-21 從基金後台接過來）只放約最近一個月的配息基準日，停一段就少一段，所以每天抓。
    // 排在淨值後一分鐘：Neon 已經醒著，不多醒；檔案多在平日下午更新，當晚就進來。週日照其他支不跑。
    { name: 'fund-distribution-daily', path: '/api/ingest/fund-distribution', schedule: '3 22 * * 1-6' },
    // 利率健檢的三個來源（使用者 2026-12-22 決定收），接在清晨那批後面，Neon 還醒著。央行牌告利率工作日傍晚換檔，天天抓；
    // 聯徵中心每 3 個月、銀行局不定期才換檔，每週二跟基金基本資料一起跑一次就夠。
    { name: 'financial-institution-posted-rate-daily', path: '/api/ingest/financial-institution-posted-rate', schedule: '19 3 * * 1-6' },
    { name: 'monthly-new-loan-weekly', path: '/api/ingest/monthly-new-loan', schedule: '20 3 * * 2' },
    // 違約金這支不連來源，讀隨映像部署的 data/banking11828.csv（銀行局擋 Cloud Run，見 data/README.md）；換新版的檔後，下一個週二寫進資料庫。
    { name: 'bank-prepayment-penalty-weekly', path: '/api/ingest/bank-prepayment-penalty', schedule: '21 3 * * 2' },
    // 總經歷史（使用者 2026-12-22 決定補，回測用），每次抓到的都是整段歷史。美國公債每個交易日都有新值，天天抓；其他每月更新一次，
    // 原油是每週三，一週抓一次就夠。都接在清晨那批後面，Neon 還醒著。
    { name: 'daily-us-treasury-yield-10y-daily', path: '/api/ingest/daily-us-treasury-yield-10y', schedule: '22 3 * * 1-6' },
    { name: 'monthly-export-order-weekly', path: '/api/ingest/monthly-export-order', schedule: '23 3 * * 2' },
    { name: 'monthly-purchasing-managers-index-weekly', path: '/api/ingest/monthly-purchasing-managers-index', schedule: '24 3 * * 2' },
    { name: 'monthly-exchange-rate-weekly', path: '/api/ingest/monthly-exchange-rate', schedule: '25 3 * * 2' },
    // 信用卡消費（使用者 2026-12-26 決定收），每月換檔一次。
    { name: 'monthly-credit-card-spending-weekly', path: '/api/ingest/monthly-credit-card-spending', schedule: '26 3 * * 2' },
    // 進出口按貨品分（使用者 2026-12-26 決定收），每月約 9 日出上個月的初步值。
    { name: 'monthly-trade-value-weekly', path: '/api/ingest/monthly-trade-value', schedule: '27 3 * * 2' },
    // 三份行業銷售資料（使用者 2026-12-26 決定收）：營利事業銷售額兩個月一期，電子發票和批發零售餐飲每月換檔。
    { name: 'bimonthly-business-sales-weekly', path: '/api/ingest/bimonthly-business-sales', schedule: '28 3 * * 2' },
    { name: 'monthly-einvoice-sales-weekly', path: '/api/ingest/monthly-einvoice-sales', schedule: '29 3 * * 2' },
    { name: 'monthly-wholesale-retail-food-sales-weekly', path: '/api/ingest/monthly-wholesale-retail-food-sales', schedule: '30 3 * * 2' },
    { name: 'daily-wti-crude-oil-price-weekly', path: '/api/ingest/daily-wti-crude-oil-price', schedule: '23 3 * * 4' },
    // 評議中心、勞退基金（使用者 2026-12-23 決定收）。期交所三支 2026-12-26 移交 oingg-taifex-ts，gov 不收期交所的資料。
    // 評議中心每季、勞動部每月 1 日前後更新，一週抓一次。
    { name: 'monthly-labor-pension-fund-return-weekly', path: '/api/ingest/monthly-labor-pension-fund-return', schedule: '29 3 * * 4' },
    { name: 'monthly-labor-fund-sector-weight-weekly', path: '/api/ingest/monthly-labor-fund-sector-weight', schedule: '30 3 * * 4' },
    { name: 'quarterly-insurer-dispute-weekly', path: '/api/ingest/quarterly-insurer-dispute', schedule: '31 3 * * 4' },
    // 營建、房市（使用者 2026-12-23 決定收，訓練營造股指標用），都是每月更新一次、每次抓整段歷史，一週抓一次。建照使照要抓 6 段、約 30 秒，排最後。
    { name: 'monthly-construction-cost-index-weekly', path: '/api/ingest/monthly-construction-cost-index', schedule: '32 3 * * 4' },
    { name: 'monthly-five-major-bank-new-loan-weekly', path: '/api/ingest/monthly-five-major-bank-new-loan', schedule: '33 3 * * 4' },
    { name: 'monthly-building-sale-registration-weekly', path: '/api/ingest/monthly-building-sale-registration', schedule: '34 3 * * 4' },
    { name: 'monthly-building-permit-weekly', path: '/api/ingest/monthly-building-permit', schedule: '35 3 * * 4' },
    // 房市五支、人口一支（使用者 2026-12-26 決定收），都是每月換檔。新青安只有最新一個月，漏了補不回來；人口那支一次最多約 2 分鐘，排最後。
    { name: 'monthly-ownership-registration-weekly', path: '/api/ingest/monthly-ownership-registration', schedule: '36 3 * * 4' },
    { name: 'monthly-building-start-weekly', path: '/api/ingest/monthly-building-start', schedule: '37 3 * * 4' },
    { name: 'monthly-taipei-housing-price-index-weekly', path: '/api/ingest/monthly-taipei-housing-price-index', schedule: '38 3 * * 4' },
    { name: 'monthly-consumer-loan-balance-weekly', path: '/api/ingest/monthly-consumer-loan-balance', schedule: '39 3 * * 4' },
    { name: 'monthly-youth-home-loan-weekly', path: '/api/ingest/monthly-youth-home-loan', schedule: '40 3 * * 4' },
    { name: 'monthly-township-population-weekly', path: '/api/ingest/monthly-township-population', schedule: '41 3 * * 4' },
    // 貸款、基金費用、保險公司（使用者 2026-12-26 決定收）。基金費用只有最新一個月、保險公司只有最新一季，漏了補不回來。
    { name: 'monthly-loan-balance-weekly', path: '/api/ingest/monthly-loan-balance', schedule: '42 3 * * 4' },
    { name: 'monthly-fund-expense-weekly', path: '/api/ingest/monthly-fund-expense', schedule: '43 3 * * 4' },
    { name: 'insurer-financial-weekly', path: '/api/ingest/insurer-financial', schedule: '44 3 * * 4' },
    // 退休、保險市場、稅、地價（使用者 2026-12-26 決定收）。國保基金收益率只有最近約 13 個月、勞退核發級距只有最近一年。稅收和所得各要一到兩分鐘，錯開。
    { name: 'pension-weekly', path: '/api/ingest/pension', schedule: '45 3 * * 4' },
    { name: 'annual-life-expectancy-weekly', path: '/api/ingest/annual-life-expectancy', schedule: '46 3 * * 4' },
    { name: 'monthly-insurance-market-weekly', path: '/api/ingest/monthly-insurance-market', schedule: '47 3 * * 4' },
    { name: 'monthly-tax-revenue-weekly', path: '/api/ingest/monthly-tax-revenue', schedule: '48 3 * * 4' },
    { name: 'annual-income-tax-weekly', path: '/api/ingest/annual-income-tax', schedule: '50 3 * * 4' },
    { name: 'land-price-weekly', path: '/api/ingest/land-price', schedule: '52 3 * * 4' },
    // 家庭收支、醫療費用（使用者 2026-12-26 問到，當天收）。
    { name: 'annual-household-finance-weekly', path: '/api/ingest/annual-household-finance', schedule: '54 3 * * 4' },
    { name: 'medical-fee-weekly', path: '/api/ingest/medical-fee', schedule: '55 3 * * 4' },
  ] satisfies SchedulerJobConfig[],
};
