/**
 * Cloud Scheduler 的「意圖排程表」——照 `oingg-twse-ts` 的模式（`scripts/scheduler.config.ts` +
 * `scripts/reconcileScheduler.ts`），single source of truth，改排程直接改這裡，不要手動
 * `gcloud scheduler jobs update`。
 *
 * 2026-09-21 把這份 config 加進 repo 時，GCP 上已經有 9 個手動建的 job 跑了三週（2026-09-02 起，
 * 每次都 200，見 Cloud Logging）——這裡是把那 9 個既有的意圖原樣收編，不是重新設計：
 * 名稱、觸發日、SA 全部照舊，只做兩個改動：(1) 分鐘從全部 :00 改成每支錯開——tpex-ts 上線後的
 * 實戰回饋，同一個上游端點在整點被觸發的瞬間偶爾慢到逾時，整點是全世界 cron 的預設時間；而且原本
 * 9 支全擠在 03:00，週一/週二的兩支 weekly 跟各月更 job 一年會撞到幾次同一分鐘（例如週一剛好是
 * 3 日），錯開後 reconcileScheduler.ts 的撞分鐘檢查才會乾淨；(2) 新增 cbc-policy-rate-daily。
 *
 * 原本的節奏是「對齊各來源的發布日」（CBC 月報 5 日、CPI 10 日、失業率 23 日、景氣燈號 28 日、
 * GDP 2/5/8/11 月 20 日）。**2026-10-30 使用者核准全部改成每天跑**，跟 twse-ts/sitca-ts 一樣「每天打、
 * 靠 no-op upsert 吸收」。原因是一個月只抓一次的話，發布晚了或那次抓失敗，就整整晚一個月：
 * data-rust 加資料新鮮度監看時發現，CPI 10/10 那次抓主計總處回 502、3 次重試都失敗，九月 CPI 要等到
 * 11/10；景氣指標 10/28 03:22 回 200，但國發會的開放資料檔當時還沒換，九月要等到 11/28。
 * 這 11 支都是秒級的小檔案，每天打沒有負擔。只有勞動部兩份（年更的現況快照）跟 322MB 的稅籍檔
 * 維持每月。名稱也從 -monthly/-quarterly 改成 -daily：reconcile 不會刪 job，舊名要手動
 * `gcloud scheduler jobs delete`。2026-11-12 管理站請各後台核對排程有沒有濫用，使用者再次確認其餘 10 支
 * 維持每天，只有景氣峰谷日期改回每月（理由見該 job），勞動部仲介三支停用；11-13 使用者裁定連程式一起刪掉
 * （見 src/routes.ts 的移除紀錄）。2026-11-14 使用者決定 03:02～05:22 這 13 支週日不跑（`* * 1-6`）。使用者
 * 定的原則是週末一定要看得到週五的資料：週五晚上才出來的，週六清晨就要進來，所以週六照跑。週六清晨之後
 * 到週一清晨，這些來源實務上不會再發布；PRD 實測週末的匯入也從沒推進過資料日期（批次每天跑以來 3 個週末、
 * 淨值 10 個週末），來源又都留整段歷史，週日不跑什麼都不會少。名稱照舊用 -daily，管理站首頁照名稱結尾
 * 判斷優先度。fund-daily-nav 照每天跑，但不是為了資料：nav.csv 在平日 22:02 是前一個交易日其餘約 4,000 檔
 * 加當天先出的約 490 檔，每列只出現在一天的檔裡；週末的檔只有 36 列左右，從沒寫進新列，週五其餘約 3,950 檔
 * 要到週一才出，排程補不了。週末照跑是因為「25 小時沒有成功」的告警拉不長，停了每個週末都會誤報
 * （見 README 的告警段落）。2026-11-22 管理站轉使用者的話再核一次（重複拉大量資料、沒效果的要拿掉）：頻率都不用改，
 * 改的是抓法。主計總處三個 XML 原本不壓縮下載（CPI 一份 15.8MB），改要 gzip（1.1MB）；ECB 改抓調整日序列，四支的回應從
 * 約 2MB 降到 14KB，銅層只在利率調整時才多存一份。理由見 adapters/dgbas/client.ts、domains/ecbPolicyRate/parser.ts。
 * - 2026-12-19 清晨這批改成每分鐘一支、排在 03:02～03:18（原本每 5 分鐘一支，03:02～05:22）：每支只跑 1～30 秒，
 *   但 Neon 每次被叫醒至少醒 5 分鐘，5 分鐘一支等於整段都醒著等下一支（12-07～12-18 平均每天因此醒約 57 分鐘）。
 *   管理站轉使用者「server 開著沒做事只是在等待」的盤點。每支都比原本早，資料不會變慢；排程還是 18 支，沒有合併。
 * - fund-daily-nav 每天 22:00：SITCA 的 nav.csv 是 T 日晚間陸續發布，22:00 抓到的是 T 日部分
 *   （實測 2026-09-21 當天 467 檔）；檔案本身是 2 個交易日的滾動窗口，隔天 22:00 那次會把 T 日補齊
 *   （09-18 最後是 4445 檔），所以不用另外排隔天早上的補抓。
 * - job 平常都在 30 秒內完成，attemptDeadline 用預設 180s（2026-11-19 看近 7 天的請求紀錄：最久的是 ECB 和淨值，
 *   約 19 秒，其他都在 10 秒內）。上游卡住時由 shared/bronze.ts 的 40 秒逾時先放棄（2026-12-22 ECB 有一次跑了
 *   177.8 秒，差一點被切斷）。原本唯一的 long-running job 是每月 3 日的
 *   labor-broker-tax-registration（串流掃財政部 322MB 稅籍檔，設到上限 1800s），2026-11-13 隨仲介三支刪掉；
 *   2026-10-07 之前還有兩支（company-profile-refresh-tracked-weekly 與
 *   company-industry-classification-monthly）隨公司產業分類整組移除。
 *
 * 新增的 cbc-policy-rate-daily 刻意每天跑（2026-11-14 起週日不跑）而不是跟公債殖利率一樣每月 5 日：這份是「利率調整事件」
 * 序列（每列一次理監事會決議的生效日），用途是疊在股價上看事件，理監事會在 3/6/9/12 月中下旬
 * 開會，月初才抓會晚兩週以上；請求本身是秒級的 JSON，每天打沒有成本。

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
    // 告警「4 次都失敗才寄」的門檻就是這個數（scripts/alert-policy-scheduler-attempt-failures.json 的 thresholdValue），改了要一起改
    maxRetryAttempts: 3,
    minBackoff: '30s',
    maxBackoff: '120s',
    attemptDeadline: '180s',
  },
  jobs: [
    // 央行統計資料庫（cpx.cbc.gov.tw）——月報系列（公債殖利率、貨幣總計數、匯率）都是隨《金融統計
    // 月報》在每月 25 日前後一起更新上個月的資料；匯率雖是日資料但也是這個節奏批次補上（見
    // dailyUsdTwdRate/route.ts）。週一到週六打，月報哪天出來隔天清晨就進來（2026-10-30 起每天打，
    // 2026-11-14 起週日不打，理由見檔頭）。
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
    { name: 'daily-wti-crude-oil-price-weekly', path: '/api/ingest/daily-wti-crude-oil-price', schedule: '23 3 * * 4' },
    // 期交所、評議中心、勞退基金（使用者 2026-12-23 決定收）。期交所的部位檔只有最新一個交易日，漏一天就少一天，所以一天抓兩次
    // （使用者 2026-12-24 決定）：檔案約 19:00 換成當天的（2026-12-23 量到 18:59～19:09，只量過一天），22 點那次抓當天的，隔天清晨再抓一次。
    // 不能只留 22 點：哪天晚公布，那次會抓到前一天的檔卻照樣成功，當天的就漏了。兩次都失敗的話，要在下一次換檔（約 19:00）前手動補跑。
    // 評議中心每季、勞動部每月 1 日前後更新，一週抓一次。
    { name: 'daily-futures-institutional-position-daily', path: '/api/ingest/daily-futures-institutional-position', schedule: '26 3,22 * * 1-6' },
    { name: 'daily-futures-large-trader-position-daily', path: '/api/ingest/daily-futures-large-trader-position', schedule: '27 3,22 * * 1-6' },
    { name: 'daily-taiex-option-put-call-ratio-daily', path: '/api/ingest/daily-taiex-option-put-call-ratio', schedule: '28 3,22 * * 1-6' },
    { name: 'monthly-labor-pension-fund-return-weekly', path: '/api/ingest/monthly-labor-pension-fund-return', schedule: '29 3 * * 4' },
    { name: 'monthly-labor-fund-sector-weight-weekly', path: '/api/ingest/monthly-labor-fund-sector-weight', schedule: '30 3 * * 4' },
    { name: 'quarterly-insurer-dispute-weekly', path: '/api/ingest/quarterly-insurer-dispute', schedule: '31 3 * * 4' },
    // 營建、房市（使用者 2026-12-23 決定收，訓練營造股指標用），都是每月更新一次、每次抓整段歷史，一週抓一次。建照使照要抓 6 段、約 30 秒，排最後。
    { name: 'monthly-construction-cost-index-weekly', path: '/api/ingest/monthly-construction-cost-index', schedule: '32 3 * * 4' },
    { name: 'monthly-five-major-bank-new-loan-weekly', path: '/api/ingest/monthly-five-major-bank-new-loan', schedule: '33 3 * * 4' },
    { name: 'monthly-building-sale-registration-weekly', path: '/api/ingest/monthly-building-sale-registration', schedule: '34 3 * * 4' },
    { name: 'monthly-building-permit-weekly', path: '/api/ingest/monthly-building-permit', schedule: '35 3 * * 4' },
  ] satisfies SchedulerJobConfig[],
};
