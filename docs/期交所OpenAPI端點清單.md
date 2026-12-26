# 期交所 OpenAPI 端點清單（135 支）

2026-12-26 整理：名稱和欄位說明取自官方 [swagger.json](https://openapi.taifex.com.tw/swagger.json)，筆數、涵蓋日期和範例是當天每支實際抓一次的結果。要查欄位，用中文或英文欄名在這頁搜尋。

## 怎麼用

- 網址是 `https://openapi.taifex.com.tw/v1/<端點>`，不用金鑰，也沒有任何參數：給什麼就是什麼，不能指定日期。
- 直接開是 JSON（英文欄名）；請求帶 `Accept: text/csv` 是 CSV（中文欄名）。兩種的內容和欄位順序相同，下面每支都列了對照。
- 值全部是字串。日期是西元：`20261224`、`202612` 或 `2026`。沒有值寫 `-` 或留空。
- 端點打錯不會回 404，會轉址到首頁。
- 看「涵蓋」就知道漏抓補不補得回來：只有 1 天的，下次換檔後就拿不到了。
- 涵蓋停在很久以前的有兩種：鉅額交易那幾支只給最近一次成交；利率類（`InterestRateFuturesMargining`、`FinalSettlementPriceIR`、`SettledPositionsIR`、`va06`）和 `FinalSettlementPrice` 看起來已經停更，後者改用分類的那幾支（例如 `FinalSettlementPriceIndexFutures`、`FinalSettlementPriceSSF`）。
- `InterestRateFuturesMargining` 的 CSV 是 Big5 編碼，其他是 UTF-8。
- 換檔時間：這次 135 支的檔案都是 2026-12-25 06:36～06:40 產生的，內容是前一個交易日 12-24。只看過這一次。

## 要收新的之前

- 授權目前只確認過已收的三支（政府資料開放平臺有登記）。其他的先查有沒有登記，再決定。
- 期貨每日行情、保證金、歷史年檔先不收（使用者 2026-12-24 決定）。
- 加一支：仿照 [dailyTaiexOptionPutCallRatio](../src/domains/dailyTaiexOptionPutCallRatio/service.ts)，再放進 [ingestGroups.ts](../src/shared/ingestGroups.ts) 的一組。

## 總表

**粗體**是已經在收的，資料在 `export` 的 view：[臺指選擇權Put/Call比](#putcallratio) → `v_daily_taiex_option_put_call_ratios`、[期貨大額交易人未沖銷部位資料](#openinterestoflargetradersfutures) → `v_daily_futures_large_trader_positions`、[期貨市場三大法人-區分各期貨契約-依日期](#marketdataofmajorinstitutionaltradersdetailsoffuturescontractsbythedate) → `v_daily_futures_institutional_positions`。

### 行情與逐筆成交（8）

| 資料 | 端點 | 涵蓋 | 筆數 |
|---|---|---|---:|
| [期貨每日交易行情](#dailymarketreportfut) | `DailyMarketReportFut` | 2026-12-24（1 天） | 2,159 |
| [選擇權每日交易行情](#dailymarketreportopt) | `DailyMarketReportOpt` | 2026-12-24（1 天） | 11,922 |
| [每日外幣參考匯率](#dailyforeignexchangerates) | `DailyForeignExchangeRates` | 2026-11-02～2026-12-24（39 天） | 39 |
| [每日期貨每筆成交資料](#timeandsalesdata) | `TimeAndSalesData` | 至少 2026-12-23～2026-12-24（2 天） | 超過 77,028 |
| [每日期貨價差委託成交概況表](#dailyvolumereportoncalendarspreadorders) | `DailyVolumeReportOnCalendarSpreadOrders` | 2026-12-23～2026-12-24（2 天） | 350 |
| [每日期貨價差每筆成交資料](#timeandsalesdataoncalendarspreadorders) | `TimeAndSalesDataOnCalendarSpreadOrders` | 2026-12-23～2026-12-24（2 天） | 18,015 |
| [每日選擇權每筆成交資料](#optionstimeandsalesdata) | `OptionsTimeAndSalesData` | 至少 2026-12-23～2026-12-24（2 天） | 超過 66,156 |
| [每日股票期貨交易量前十大統計表](#stftop10) | `STFTop10` | 2026-12-24（1 天） | 10 |

### 三大法人（10）

| 資料 | 端點 | 涵蓋 | 筆數 |
|---|---|---|---:|
| [期貨市場三大法人-總表-依日期](#marketdataofmajorinstitutionaltradersgeneralbythedate) | `MarketDataOfMajorInstitutionalTradersGeneralBytheDate` | 2026-12-24（1 天） | 3 |
| [期貨市場三大法人-總表-依週別](#marketdataofmajorinstitutionaltradersgeneralbytheweek) | `MarketDataOfMajorInstitutionalTradersGeneralBytheWeek` | 2026-12-21 起那一週 | 3 |
| [期貨市場三大法人-區分期貨與選擇權二類-依日期](#marketdataofmajorinstitutionaltradersdividedbyfuturesandoptionsbythedate) | `MarketDataOfMajorInstitutionalTradersDividedByFuturesAndOptionsBytheDate` | 2026-12-24（1 天） | 3 |
| [期貨市場三大法人-區分期貨與選擇權二類-依週別](#marketdataofmajorinstitutionaltradersdividedbyfuturesandoptionsbytheweek) | `MarketDataOfMajorInstitutionalTradersDividedByFuturesAndOptionsBytheWeek` | 2026-12-21 起那一週 | 3 |
| **[期貨市場三大法人-區分各期貨契約-依日期](#marketdataofmajorinstitutionaltradersdetailsoffuturescontractsbythedate)** | `MarketDataOfMajorInstitutionalTradersDetailsOfFuturesContractsBytheDate` | 2026-12-24（1 天） | 66 |
| [期貨市場三大法人-區分各期貨契約-依週別](#marketdataofmajorinstitutionaltradersdetailsoffuturescontractsbytheweek) | `MarketDataOfMajorInstitutionalTradersDetailsOfFuturesContractsBytheWeek` | 2026-12-21 起那一週 | 66 |
| [期貨市場三大法人-區分各選擇權契約-依日期](#marketdataofmajorinstitutionaltradersdetailsofoptionscontractsbythedate) | `MarketDataOfMajorInstitutionalTradersDetailsOfOptionsContractsBytheDate` | 2026-12-24（1 天） | 15 |
| [期貨市場三大法人-區分各選擇權契約-依週別](#marketdataofmajorinstitutionaltradersdetailsofoptionscontractsbytheweek) | `MarketDataOfMajorInstitutionalTradersDetailsOfOptionsContractsBytheWeek` | 2026-12-21 起那一週 | 15 |
| [期貨市場三大法人-選擇權買賣權分計-依日期](#marketdataofmajorinstitutionaltradersdetailsofcallsandputsbythedate) | `MarketDataOfMajorInstitutionalTradersDetailsOfCallsAndPutsBytheDate` | 2026-12-24（1 天） | 30 |
| [期貨市場三大法人-選擇權買賣權分計-依週別](#marketdataofmajorinstitutionaltradersdetailsofcallsandputsbytheweek) | `MarketDataOfMajorInstitutionalTradersDetailsOfCallsAndPutsBytheWeek` | 2026-12-21 起那一週 | 30 |

### 大額交易人、未平倉與選擇權指標（7）

| 資料 | 端點 | 涵蓋 | 筆數 |
|---|---|---|---:|
| [選擇權每日Delta值](#dailyoptionsdelta) | `DailyOptionsDelta` | 沒有日期欄 | 8,614 |
| **[臺指選擇權Put/Call比](#putcallratio)** | `PutCallRatio` | 2026-11-24～2026-12-24（23 天） | 23 |
| **[期貨大額交易人未沖銷部位資料](#openinterestoflargetradersfutures)** | `OpenInterestOfLargeTradersFutures` | 2026-12-24（1 天） | 1,414 |
| [選擇權大額交易人未沖銷部位資料](#openinterestoflargetradersoptions) | `OpenInterestOfLargeTradersOptions` | 2026-12-24（1 天） | 320 |
| [每日股價指數類選擇權未平倉量增減](#va01) | `va01` | 2026-12-24（1 天） | 1 |
| [每日個股選擇權未平倉量增減(區分股票與ETF)](#va02) | `va02` | 2026-12-24（1 天） | 2 |
| [每日商品類選擇權未平倉量增減](#va03) | `va03` | 2026-12-24（1 天） | 1 |

### 鉅額交易（10）

| 資料 | 端點 | 涵蓋 | 筆數 |
|---|---|---|---:|
| [鉅額交易逐筆撮合之單式委託成交](#blocktradecontinuousmatchingsingleorder) | `BlockTradeContinuousMatchingSingleOrder` | 2026-05-28（1 天） | 1 |
| [鉅額交易逐筆撮合之組合式委託成交](#blocktradecontinuousmatchingcombinationorder) | `BlockTradeContinuousMatchingCombinationOrder` | 2018-01-17（1 天） | 2 |
| [期貨市場鉅額交易議價申報成交](#blocktradenegotiation) | `BlockTradeNegotiation` | 2026-12-24（1 天） | 3 |
| [期貨市場鉅額交易各商品成交資訊](#blocktrade) | `BlockTrade` | 2026-12-24（1 天） | 3 |
| [鉅額交易逐筆撮合之單式委託成交-期貨商品](#btcontinuousmatchingsingleorderfutures) | `BTContinuousMatchingSingleOrderFutures` | 2026-05-28（1 天） | 1 |
| [鉅額交易逐筆撮合之單式委託成交-選擇權商品](#btcontinuousmatchingsingleorderoptions) | `BTContinuousMatchingSingleOrderOptions` | 2012-12-14（1 天） | 1 |
| [鉅額交易各商品成交資訊-期貨商品](#btdailytradeinformationfutures) | `BTDailyTradeInformationFutures` | 2026-12-24（1 天） | 1 |
| [鉅額交易各商品成交資訊-選擇權商品](#btdailytradeinformationoptions) | `BTDailyTradeInformationOptions` | 2026-12-24（1 天） | 2 |
| [鉅額交易成交量統計-期貨商品](#dailysummaryofblocktradefutures) | `DailySummaryOfBlockTradeFutures` | 2026-12-24（1 天） | 1 |
| [鉅額交易成交量統計-選擇權商品](#dailysummaryofblocktradeoptions) | `DailySummaryOfBlockTradeOptions` | 2026-12-24（1 天） | 1 |

### 最後結算價（10）

| 資料 | 端點 | 涵蓋 | 筆數 |
|---|---|---|---:|
| [期貨商品最後結算價](#finalsettlementprice) | `FinalSettlementPrice` | 2025-07-11～2025-12-05（13 天） | 392 |
| [最後結算價-期貨商品](#finalsettlementpricefutures) | `FinalSettlementPriceFutures` | 2026-12-23（1 天） | 1 |
| [最後結算價-選擇權商品](#finalsettlementpriceoptions) | `FinalSettlementPriceOptions` | 2026-12-23（1 天） | 8 |
| [最後結算價-股票期貨](#finalsettlementpricessf) | `FinalSettlementPriceSSF` | 2026-12-16（1 天） | 349 |
| [最後結算價-股票選擇權](#finalsettlementpricesso) | `FinalSettlementPriceSSO` | 2026-12-23（1 天） | 7 |
| [最後結算價-股價指數類（指數期貨）](#finalsettlementpriceindexfutures) | `FinalSettlementPriceIndexFutures` | 2026-12-23（1 天） | 1 |
| [最後結算價-股價指數類（指數選擇權）](#finalsettlementpriceindexoptions) | `FinalSettlementPriceIndexOptions` | 2026-12-23（1 天） | 1 |
| [最後結算價-利率類](#finalsettlementpriceir) | `FinalSettlementPriceIR` | 2019-09-11（1 天） | 1 |
| [最後結算價-商品類](#finalsettlementpricegold) | `FinalSettlementPriceGold` | 2026-12-02（1 天） | 1 |
| [最後結算價-匯率類](#finalsettlementpricefx) | `FinalSettlementPriceFx` | 2026-12-14（1 天） | 6 |

### 到期履約交割（11）

| 資料 | 端點 | 涵蓋 | 筆數 |
|---|---|---|---:|
| [到期契約履約交割](#settledpositionsofcontractsonexpirationdate) | `SettledPositionsOfContractsOnExpirationDate` | 2026-10-02～2026-12-23（15 天） | 732 |
| [到期契約履約交割-期貨商品](#settledpositionsfutures) | `SettledPositionsFutures` | 2026-12-23（1 天） | 1 |
| [到期契約履約交割-選擇權商品](#settledpositionsoptions) | `SettledPositionsOptions` | 2026-12-23（1 天） | 18 |
| [到期契約履約交割-股價指數類（指數期貨）](#settledpositionsindexfutures) | `SettledPositionsIndexFutures` | 2026-12-23（1 天） | 1 |
| [到期契約履約交割-股價指數類（指數選擇權）](#settledpositionsindexoptions) | `SettledPositionsIndexOptions` | 2026-12-23（1 天） | 2 |
| [到期契約履約交割-股票類（股票期貨）](#settledpositionsssf) | `SettledPositionsSSF` | 2026-12-16（1 天） | 349 |
| [到期契約履約交割-股票類（股票選擇權）](#settledpositionssso) | `SettledPositionsSSO` | 2026-12-23（1 天） | 14 |
| [到期契約履約交割-利率類](#settledpositionsir) | `SettledPositionsIR` | 2019-09-11（1 天） | 1 |
| [到期契約履約交割-商品類](#settledpositionsgold) | `SettledPositionsGold` | 2026-10-29（1 天） | 4 |
| [到期契約履約交割-匯率類](#settledpositionsfx) | `SettledPositionsFX` | 2022-09-21～2026-12-14（2 天） | 22 |
| [到期契約履約交割-匯率期貨類](#settledpositionsfxfutures) | `SettledPositionsFXFutures` | 2026-12-14（1 天） | 6 |

### 保證金、抵繳標的與費用（11）

| 資料 | 端點 | 涵蓋 | 筆數 |
|---|---|---|---:|
| [期交所期貨暨選擇權商品相關費用表](#futuresandoptionsfeeschedule) | `FuturesAndOptionsFeeSchedule` | 沒有日期欄 | 38 |
| [期貨保證金一覽表-股價指數類](#indexfuturesandoptionsmargining) | `IndexFuturesAndOptionsMargining` | 2026-12-24（1 天） | 31 |
| [保證金一覽表-利率類](#interestratefuturesmargining) | `InterestRateFuturesMargining` | 2019-09-11（1 天） | 1 |
| [期貨保證金一覽表-商品類](#goldfuturesandoptionsmargining) | `GoldFuturesAndOptionsMargining` | 2026-12-24（1 天） | 6 |
| [期貨保證金一覽表-股票類](#singlestockfuturesmargining) | `SingleStockFuturesMargining` | 2026-12-24（1 天） | 300 |
| [期貨保證金一覽表-股票類(ETF)](#singlestockfuturesetfmargining) | `SingleStockFuturesETFMargining` | 2026-12-24（1 天） | 27 |
| [期貨市場有價證券保證金之可抵繳標的-公債](#acceptablecollateralgovernmentbonds) | `AcceptableCollateralGovernmentBonds` | 2026-12-28（1 天） | 149 |
| [期貨市場有價證券保證金之可抵繳標的-國際債](#acceptablecollateralinternationalbonds) | `AcceptableCollateralInternationalBonds` | 2026-12-28（1 天） | 792 |
| [期貨市場有價證券保證金之可抵繳標的-股票(含ETF)](#acceptablecollateralstock) | `AcceptableCollateralStock` | 2026-12-28（1 天） | 275 |
| [保證金一覽表-匯率類](#fxfuturesandoptionsmargining) | `FXFuturesAndOptionsMargining` | 2026-12-24（1 天） | 6 |
| [有價證券保證金之可抵繳標的增刪紀錄(股票類含ETF)](#acceptablecollaterallogstock) | `AcceptableCollateralLogStock` | 2026-08-19～2026-12-17（12 天） | 15 |

### 契約標的、調整與部位限制（11）

| 資料 | 端點 | 涵蓋 | 筆數 |
|---|---|---|---:|
| [盤後交易時段指定豁免及非豁免代為沖銷商品](#productsexemptedah) | `productsExemptedAH` | 2026-12-24（1 天） | 26 |
| [股票期貨/選擇權調整型契約資訊內容](#ssfadjustedinfo) | `SSFAdjustedInfo` | 2026-12-24（1 天） | 15 |
| [股票期貨調整開盤參考價(盤後交易時段)](#ssfrefferedopeningpriceah) | `SSFRefferedOpeningPriceAh` | 2026-11-20～2026-12-10（2 天） | 15 |
| [股票期貨/選擇權調整開盤參考價](#ssfrefferedopeningprice) | `SSFRefferedOpeningPrice` | 2026-11-27～2026-12-23（7 天） | 92 |
| [股票期貨/選擇權契約調整一覽事項](#contractadj) | `ContractAdj` | 2026-10-07～2027-01-05（21 天） | 45 |
| [個股類全市場部位限制](#totalmarketpositionlimitforsinglestockfuturesandequityoptions) | `TotalMarketPositionLimitForSingleStockFuturesAndEquityOptions` | 2026-12-24（1 天） | 349 |
| [股票期貨契約調整開盤參考價](#singlestockfuturescontractreferredopeningprice) | `SingleStockFuturesContractReferredOpeningPrice` | 2026-11-27～2026-12-23（7 天） | 92 |
| [交易人部位限制-非個股類](#positionlimitnonequity) | `PositionLimitNonEquity` | 沒有日期欄 | 31 |
| [交易人部位限制-個股類](#positionlimitequity) | `PositionLimitEquity` | 沒有日期欄 | 327 |
| [股票期貨交易標的](#ssflists) | `SSFLists` | 沒有日期欄 | 327 |
| [股票選擇權交易標的](#ssolists) | `SSOLists` | 沒有日期欄 | 32 |

### 成交量與成交金額統計（23）

| 資料 | 端點 | 涵蓋 | 筆數 |
|---|---|---|---:|
| [各商品年成交量統計表](#annualtradingvolume) | `AnnualTradingVolume` | 1998～2025（28 年） | 585 |
| [市場參與者統計](#marketparticipants) | `MarketParticipants` | 2025-01～2026-11（23 個月） | 23 |
| [期貨各類交易人各商品交易量統計表](#monthlytradingstatisticsfutures) | `MonthlyTradingStatisticsFutures` | 2026-11（1 個月） | 4 |
| [選擇權各類交易人各商品交易量統計表](#monthlytradingstatisticsoptions) | `MonthlyTradingStatisticsOptions` | 2026-11（1 個月） | 3 |
| [商品年成交量統計-股價指數類（指數期貨）](#annualtradingindexfutures) | `AnnualTradingIndexFutures` | 1998～2025（28 年） | 263 |
| [商品年成交量統計-股價指數類（指數選擇權）](#annualtradingindexoptions) | `AnnualTradingIndexOptions` | 2001～2025（25 年） | 99 |
| [商品年成交量統計-股票類（股票期貨）](#annualtradingssf) | `AnnualTradingSSF` | 2010～2025（16 年） | 28 |
| [商品年成交量統計-股票類（股票選擇權）](#annualtradingsso) | `AnnualTradingSSO` | 2003～2025（23 年） | 34 |
| [商品年成交量統計-利率類](#annualtradingir) | `AnnualTradingIR` | 2004～2019（16 年） | 26 |
| [商品年成交量統計-商品類](#annualtradinggold) | `AnnualTradingGold` | 2006～2025（20 年） | 63 |
| [每月市場電子式交易下單統計（網路與DMA下單）](#etradeqty) | `eTradeQty` | 2026-01～2026-10（10 個月） | 10 |
| [商品年成交量統計-匯率類](#annualtradingfx) | `AnnualTradingFX` | 2015～2025（11 年） | 72 |
| [股價指數類期貨商品每月平均成交金額](#va04) | `va04` | 2018-08～2026-11（100 個月） | 100 |
| [個股期貨商品每月平均成交金額(區分股票與ETF)](#va05) | `va05` | 2010-01～2026-11（203 個月） | 349 |
| [利率期貨商品每月平均成交金額](#va06) | `va06` | 2004-01～2013-04（88 個月） | 88 |
| [股價指數類選擇權商品每月平均成交金額(權利金)](#va07) | `va07` | 2003-01～2026-11（287 個月） | 287 |
| [個股選擇權商品每月平均成交金額(權利金-區分股票與ETF)](#va08) | `va08` | 2009-01～2026-11（215 個月） | 347 |
| [商品類期貨每月平均成交金額](#va09) | `va09` | 2004-05～2026-11（269 個月） | 269 |
| [商品類選擇權每月平均成交金額(權利金)](#va10) | `va10` | 2009-01～2026-11（215 個月） | 215 |
| [匯率類期貨每月平均成交金額](#va11) | `va11` | 2015-07～2026-11（137 個月） | 137 |
| [每日個股期貨交易量統計表（區分股票與ETF）](#va12) | `va12` | 2026-12-24（1 天） | 2 |
| [每月個股期貨交易量統計表（區分股票與ETF）](#va13) | `va13` | 2026-11（1 個月） | 2 |
| [每年個股期貨交易量統計表（區分股票與ETF）](#va14) | `va14` | 2025（1 年） | 2 |

### 期貨商交易量（9）

| 資料 | 端點 | 涵蓋 | 筆數 |
|---|---|---|---:|
| [期貨商交易量日報表－期貨](#daily_fut) | `Daily_FUT` | 2026-12-01～2026-12-24（18 天） | 30,294 |
| [期貨商交易量週報表－期貨](#weekly_fut) | `Weekly_FUT` | 2026-11-30～2026-12-21 起的 4 週 | 6,732 |
| [期貨商交易量月報表－期貨](#monthly_fut) | `Monthly_FUT` | 2026-01～2026-11（11 個月） | 19,602 |
| [期貨商交易量年報表－期貨](#yearly_fut) | `Yearly_FUT` | 2016～2025（10 年） | 25,920 |
| [期貨商交易量日報表－選擇權](#daily_opt) | `Daily_OPT` | 2026-12-01～2026-12-24（18 天） | 4,860 |
| [期貨商交易量週報表－選擇權](#weekly_opt) | `Weekly_OPT` | 2026-11-30～2026-12-21 起的 4 週 | 1,080 |
| [期貨商交易量月報表－選擇權](#monthly_opt) | `Monthly_OPT` | 2026-01～2026-11（11 個月） | 3,300 |
| [期貨商交易量年報表－選擇權](#yearly_opt) | `Yearly_OPT` | 2016～2025（10 年） | 7,200 |
| [期貨商交易量週到期選擇權日報表](#daily_opt_w) | `Daily_OPT_W` | 2026-12-24（1 天） | 33 |

### 期貨商財務（17）

| 資料 | 端點 | 涵蓋 | 筆數 |
|---|---|---|---:|
| [期貨商每股淨值明細表](#netvaluepersharestatement) | `NetValuePerShareStatement` | 2026-11（1 個月） | 39 |
| [期貨商稅前累計損益明細表](#accumulatedincomestatementbeforetaxstatement) | `AccumulatedIncomeStatementBeforeTaxStatement` | 2026-11（1 個月） | 39 |
| [兼營期貨商每股淨值明細表](#netvaluepershares) | `NetValuePerShareS` | 2026-11（1 個月） | 24 |
| [專營期貨商每股淨值明細表](#netvaluepersharef) | `NetValuePerShareF` | 2026-11（1 個月） | 14 |
| [複委託期貨商每股淨值明細表](#netvaluepersharer) | `NetValuePerShareR` | 2026-11（1 個月） | 1 |
| [兼營期貨商稅前累計損益明細表](#accumulatedincomestates) | `AccumulatedIncomeStateS` | 2026-11（1 個月） | 24 |
| [專營期貨商稅前累計損益明細表](#accumulatedincomestatef) | `AccumulatedIncomeStateF` | 2026-11（1 個月） | 14 |
| [複委託期貨商稅前累計損益明細表](#accumulatedincomestater) | `AccumulatedIncomeStateR` | 2026-11（1 個月） | 1 |
| [兼營期貨商稅前損益排序表](#netincomerankings) | `NetIncomeRankingS` | 2026-11（1 個月） | 24 |
| [專營期貨商稅前損益排序表](#netincomerankingf) | `NetIncomeRankingF` | 2026-11（1 個月） | 14 |
| [複委託期貨商稅前損益排序表](#netincomerankingr) | `NetIncomeRankingR` | 2026-11（1 個月） | 1 |
| [兼營期貨商稅前累計損益彙總表](#incomestatements) | `IncomeStatementS` | 2026-11（1 個月） | 24 |
| [專營期貨商稅前累計損益彙總表](#incomestatementf) | `IncomeStatementF` | 2026-11（1 個月） | 14 |
| [複委託期貨商稅前累計損益彙總表](#incomestatementr) | `IncomeStatementR` | 2026-11（1 個月） | 1 |
| [兼營期貨商每股稅前盈餘統計表](#epsbeforetaxs) | `EPSBeforeTaxS` | 2026-11（1 個月） | 24 |
| [專營期貨商每股稅前盈餘統計表](#epsbeforetaxf) | `EPSBeforeTaxF` | 2026-11（1 個月） | 14 |
| [複委託期貨商每股稅前盈餘統計表](#epsbeforetaxr) | `EPSBeforeTaxR` | 2026-11（1 個月） | 1 |

### 名冊（8）

| 資料 | 端點 | 涵蓋 | 筆數 |
|---|---|---|---:|
| [店頭集中結算會員名冊](#ccp_cmlists) | `CCP_CMLists` | 2026-12-24（1 天） | 33 |
| [保管銀行名冊](#custodianbanklists) | `CustodianBankLists` | 2026-12-24（1 天） | 30 |
| [結算會員名冊](#cmlists) | `CMLists` | 2026-12-24（1 天） | 27 |
| [結算銀行名冊](#clearingbanklists) | `ClearingBankLists` | 2026-12-24（1 天） | 8 |
| [期貨商總公司名冊](#fcmlists) | `FCMLists` | 沒有日期欄 | 39 |
| [期貨商分公司名冊](#fcmbranchlists) | `FCMBranchLists` | 沒有日期欄 | 90 |
| [期貨商品造市者清單](#marketmakerlistsfut) | `MarketMakerListsFut` | 沒有日期欄 | 54 |
| [選擇權商品造市者清單](#marketmakerlistsopt) | `MarketMakerListsOpt` | 沒有日期欄 | 19 |

## 欄位

順序同總表。範例是檔案的第一筆。

### DailyMarketReportFut

期貨每日交易行情。涵蓋 2026-12-24（1 天），2,159 筆。[開啟](https://openapi.taifex.com.tw/v1/DailyMarketReportFut)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 日期 | `Date` | 20261224 |
| 契約 | `Contract` | ZFF |
| 到期月份(週別) | `ContractMonth(Week)` | 202701 |
| 開盤價 | `Open` | 2942.8 |
| 最高價 | `High` | 2942.8 |
| 最低價 | `Low` | 2909 |
| 最後成交價 | `Last` | 2938.8 |
| 漲跌價 | `Change` | 38 |
| 漲跌% | `%` | 1.31% |
| 合計成交量 | `Volume` | 231 |
| 結算價 | `SettlementPrice` | 2937 |
| 未沖銷契約數 | `OpenInterest` | 265 |
| 最後最佳買價 | `BestBid` | 2937.4 |
| 最後最佳賣價 | `BestAsk` | 2938 |
| 歷史最高價 | `HistoricalHigh` | 3600.4 |
| 歷史最低價 | `HistoricalLow` | 2772 |
| 是否因訊息面暫停交易 | `TradingHalt` |  |
| 交易時段 | `TradingSession` | 一般 |
| 價差對單式委託成交量 | `Volume(ExecutionsAmongSpreadOrderAndSingleOrderOnly)` |  |

### DailyMarketReportOpt

選擇權每日交易行情。涵蓋 2026-12-24（1 天），11,922 筆。[開啟](https://openapi.taifex.com.tw/v1/DailyMarketReportOpt)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 日期 | `Date` | 20261224 |
| 契約 | `Contract` | CAO |
| 到期月份(週別) | `ContractMonth(Week)` | 202612W5 |
| 履約價 | `StrikePrice` | 155 |
| 買賣權 | `CallPut` | 買權 |
| 開盤價 | `Open` | - |
| 最高價 | `High` | - |
| 最低價 | `Low` | - |
| 最後成交價 | `Close` | - |
| 成交量 | `Volume` | 0 |
| 結算價 | `SettlementPrice` | 29.2 |
| 未沖銷契約量 | `OpenInterest` | 0 |
| 最後最佳買價 | `BestBid` | - |
| 最後最佳賣價 | `BestAsk` | - |
| 歷史最高價 | `HistoricalHigh` | - |
| 歷史最低價 | `HistoricalLow` | - |
| 是否因訊息面暫停交易 | `TradingHalt` |  |
| 交易時段 | `TradingSession` | 一般 |

### DailyForeignExchangeRates

每日外幣參考匯率。涵蓋 2026-11-02～2026-12-24（39 天），39 筆。[開啟](https://openapi.taifex.com.tw/v1/DailyForeignExchangeRates)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 日期 | `Date` | 20261102 |
| 美元／新台幣(匯率) | `USD/NTD` | 32.592 |
| 人民幣／新台幣(匯率) | `RMB/NTD` | 4.906041 |
| 歐元／美元(匯率) | `EUR/USD` | 1.1201 |
| 美元／日幣(匯率) | `USD/JPY` | 157.665 |
| 英鎊／美元(匯率) | `GBP/USD` | 1.34165 |
| 澳幣／美元(匯率) | `AUD/USD` | 0.7023 |
| 美元／港幣(匯率) | `USD/HKD` | 7.84655 |
| 美元／人民幣(匯率) | `USD/RMB` | 6.64325 |
| 美元／南非幣(匯率) | `USD/ZAR` | 16.6491 |
| 紐幣／美元(匯率) | `NZD/USD` | 0.5627 |

### TimeAndSalesData

每日期貨每筆成交資料。涵蓋 至少 2026-12-23～2026-12-24（2 天），超過 77,028 筆。[開啟](https://openapi.taifex.com.tw/v1/TimeAndSalesData)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 交易日期 | `Date` | 20261224 |
| 商品代號 | `ProductCode` | BTF |
| 到期月份(週別) | `ContractMonth(Week)` | 202701 |
| 成交時間 | `TimeOfTrades` | 123225 |
| 成交價格 | `TradePrice` | 4107 |
| 成交數量(B+S) | `Volume(Buy+Sell)` | 10 |
| 近月價格 | `PriceforNearerDeliveryMonthContract` |  |
| 遠月價格 | `PriceforFurtherDeliveryMonthContract` |  |
| 開盤集合競價 | `OpeningCallAuction` |  |

### DailyVolumeReportOnCalendarSpreadOrders

每日期貨價差委託成交概況表。涵蓋 2026-12-23～2026-12-24（2 天），350 筆。[開啟](https://openapi.taifex.com.tw/v1/DailyVolumeReportOnCalendarSpreadOrders)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 交易日期 | `Date` | 20261223 |
| 商品代號 | `ProductCode` | CCF |
| 價差委託成交量(B+S) | `FuturesSpreadTradingVolume(Buy+Sell)` | 126 |
| 市場總成交量(B+S) | `MarketVolume(Buy+Sell)` | 2174 |
| 價差委託成交比率(%) | `PercentageofFuturesSpreadTradingVolumeinMarket(%)` | 5.8 |

### TimeAndSalesDataOnCalendarSpreadOrders

每日期貨價差每筆成交資料。涵蓋 2026-12-23～2026-12-24（2 天），18,015 筆。[開啟](https://openapi.taifex.com.tw/v1/TimeAndSalesDataOnCalendarSpreadOrders)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 交易日期 | `Date` | 20261224 |
| 商品代號 | `ProductCode` | CAF |
| 到期月份(週別) | `ContractMonth(Week)` | 202701/202702 |
| 成交時間 | `TimeOfTrades` | 085455 |
| 成交價格 | `TradePrice` | 0.5 |
| 成交數量(B+S) | `Volume(Buy+Sell)` | 4 |
| 近月價格 | `PriceForNearerDeliveryMonthContract` | 188 |
| 遠月價格 | `PriceforFurtherDeliveryMonthContract` | 188.5 |
| 屬價差對價差成交者 | `FuturesSpreadTrades` | * |

### OptionsTimeAndSalesData

每日選擇權每筆成交資料。涵蓋 至少 2026-12-23～2026-12-24（2 天），超過 66,156 筆。[開啟](https://openapi.taifex.com.tw/v1/OptionsTimeAndSalesData)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 交易日期 | `Date` | 20261224 |
| 商品代號 | `ProductCode` | CAO |
| 履約價格 | `StrikePrice` | 180 |
| 到期月份(週別) | `ContractMonth(Week)` | 202612W5 |
| 買賣權別 | `CallPut` | P |
| 成交時間 | `TimeOfTrades` | 120518 |
| 成交價格 | `TradePrice` | 7.95 |
| 成交數量(BorS) | `Volume(BorS)` | 5 |
| 開盤集合競價 | `OpeningCallAuction` |  |

### STFTop10

每日股票期貨交易量前十大統計表。涵蓋 2026-12-24（1 天），10 筆。[開啟](https://openapi.taifex.com.tw/v1/STFTop10)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 日期 | `Date` | 20261224 |
| 商品代號 | `Contract` | QFF |
| 商品名稱 | `ContractName` | 小型台積電期貨 |
| 成交量 | `Volume` | 28378 |

### MarketDataOfMajorInstitutionalTradersGeneralBytheDate

期貨市場三大法人-總表-依日期。涵蓋 2026-12-24（1 天），3 筆。[開啟](https://openapi.taifex.com.tw/v1/MarketDataOfMajorInstitutionalTradersGeneralBytheDate)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 日期 | `Date` | 20261224 |
| 身份別 | `Item` | 自營商 |
| 多方交易口數 | `TradingVolume(Long)` | 113296 |
| 多方交易契約金額(百萬元) | `TradingValue(Long)(Millions)` | 39157 |
| 空方交易口數 | `TradingVolume(Short)` | 107146 |
| 空方交易契約金額(百萬元) | `TradingValue(Short)(Millions)` | 47267 |
| 多空交易口數淨額 | `TradingVolume(Net)` | 6150 |
| 多空交易契約金額淨額(百萬元) | `TradingValue(Net)(Millions)` | -8110 |
| 多方未平倉口數 | `OpenInterest(Long)` | 201791 |
| 多方未平倉契約金額(百萬元) | `ContractValueOfOpenInterest(Long)(Millions)` | 48851 |
| 空方未平倉口數 | `OpenInterest(Short)` | 335755 |
| 空方未平倉契約金額(百萬元) | `ContractValueOfOpenInterest(Short)(Millions)` | 206301 |
| 多空未平倉口數淨額 | `OpenInterest(Net)` | -133964 |
| 多空未平倉契約金額淨額(百萬元) | `ContractValueOfOpenInterest(Net)(Millions)` | -157450 |

### MarketDataOfMajorInstitutionalTradersGeneralBytheWeek

期貨市場三大法人-總表-依週別。涵蓋 2026-12-21 起那一週，3 筆。[開啟](https://openapi.taifex.com.tw/v1/MarketDataOfMajorInstitutionalTradersGeneralBytheWeek)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 開始日期 | `FromDate` | 20261221 |
| 結束日期 | `ToDate` | 20261224 |
| 身份別 | `Item` | 自營商 |
| 多方交易口數 | `TradingVolume(Long)` | 545741 |
| 多方交易契約金額(百萬元) | `TradingValue(Long)(Millions)` | 214938 |
| 空方交易口數 | `TradingVolume(Short)` | 583079 |
| 空方交易契約金額(百萬元) | `TradingValue(Short)(Millions)` | 231558 |
| 多空交易口數淨額 | `TradingVolume(Net)` | -37338 |
| 多空交易契約金額淨額(百萬元) | `TradingValue(Net)(Millions)` | -16621 |
| 多方未平倉口數 | `OpenInterest(Long)` | 201791 |
| 多方未平倉契約金額(百萬元) | `ContractValueOfOpenInterest(Long)(Millions)` | 48851 |
| 空方未平倉口數 | `OpenInterest(Short)` | 335755 |
| 空方未平倉契約金額(百萬元) | `ContractValueOfOpenInterest(Short)(Millions)` | 206301 |
| 多空未平倉口數淨額 | `OpenInterest(Net)` | -133964 |
| 多空未平倉契約金額淨額(百萬元) | `ContractValueOfOpenInterest(Net)(Millions)` | -157450 |

### MarketDataOfMajorInstitutionalTradersDividedByFuturesAndOptionsBytheDate

期貨市場三大法人-區分期貨與選擇權二類-依日期。涵蓋 2026-12-24（1 天），3 筆。[開啟](https://openapi.taifex.com.tw/v1/MarketDataOfMajorInstitutionalTradersDividedByFuturesAndOptionsBytheDate)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 日期 | `Date` | 20261224 |
| 身份別 | `Item` | 自營商 |
| 期貨多方交易口數 | `FuturesTradingVolume(Long)` | 60210 |
| 選擇權多方交易口數 | `OptionsTradingVolume(Long)` | 53086 |
| 期貨多方交易契約金額(千元) | `FuturesTradingValue(Long)(Thousands)` | 38428549 |
| 選擇權多方交易契約金額(千元) | `OptionsTradingValue(Long)(Thousands)` | 728776 |
| 期貨空方交易口數 | `FuturesTradingVolume(Short)` | 57968 |
| 選擇權空方交易口數 | `OptionsTradingVolume(Short)` | 49178 |
| 期貨空方交易契約金額(千元) | `FuturesTradingValue(Short)(Thousands)` | 46680942 |
| 選擇權空方交易契約金額(千元) | `OptionsTradingValue(Short)(Thousands)` | 586012 |
| 期貨多空交易口數淨額 | `FuturesTradingVolume(Net)` | 2242 |
| 選擇權多空交易口數淨額 | `OptionsTradingVolume(Net)` | 3908 |
| 期貨多空交易契約金額淨額(千元) | `FuturesTradingValue(Net)(Thousands)` | -8252393 |
| 選擇權多空交易契約金額淨額(千元) | `OptionsTradingValue(Net)(Thousands)` | 142764 |
| 期貨多方未平倉口數 | `FuturesOpenInterest(Long)` | 154422 |
| 選擇權多方未平倉口數 | `OptionsOpenInterest(Long)` | 47369 |
| 期貨多方未平倉契約金額(千元) | `FuturesContractValueofOpenInterest(Long)(Thousands)` | 47311832 |
| 選擇權多方未平倉契約金額(千元) | `OptionsContractValueofOpenInterest(Long)(Thousands)` | 1539366 |
| 期貨空方未平倉口數 | `FuturesOpenInterest(Short)` | 298132 |
| 選擇權空方未平倉口數 | `OptionsOpenInterest(Short)` | 37623 |
| 期貨空方未平倉契約金額(千元) | `FuturesContractValueofOpenInterest(Short)(Thousands)` | 205152316 |
| 選擇權空方未平倉契約金額(千元) | `OptionsContractValueofOpenInterest(Short)(Thousands)` | 1148430 |
| 期貨多空未平倉口數淨額 | `FuturesOpenInterest(Net)` | -143710 |
| 選擇權多空未平倉口數淨額 | `OptionsOpenInterest(Net)` | 9746 |
| 期貨多空未平倉契約金額淨額(千元) | `FuturesContractValueofOpenInterest(Net)(Thousands)` | -157840484 |
| 選擇權多空未平倉契約金額淨額(千元) | `OptionsContractValueofOpenInterest(Net)(Thousands)` | 390936 |

### MarketDataOfMajorInstitutionalTradersDividedByFuturesAndOptionsBytheWeek

期貨市場三大法人-區分期貨與選擇權二類-依週別。涵蓋 2026-12-21 起那一週，3 筆。[開啟](https://openapi.taifex.com.tw/v1/MarketDataOfMajorInstitutionalTradersDividedByFuturesAndOptionsBytheWeek)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 開始日期 | `FromDate` | 20261221 |
| 結束日期 | `ToDate` | 20261224 |
| 身份別 | `Item` | 自營商 |
| 期貨多方交易口數 | `FuturesTradingVolume(Long)` | 251186 |
| 選擇權多方交易口數 | `OptionsTradingVolume(Long)` | 294555 |
| 期貨多方交易契約金額(千元) | `FuturesTradingValue(Long)(Thousands)` | 211740462 |
| 選擇權多方交易契約金額(千元) | `OptionsTradingValue(Long)(Thousands)` | 3197182 |
| 期貨空方交易口數 | `FuturesTradingVolume(Short)` | 268885 |
| 選擇權空方交易口數 | `OptionsTradingVolume(Short)` | 314194 |
| 期貨空方交易契約金額(千元) | `FuturesTradingValue(Short)(Thousands)` | 228686058 |
| 選擇權空方交易契約金額(千元) | `OptionsTradingValue(Short)(Thousands)` | 2872235 |
| 期貨多空交易口數淨額 | `FuturesTradingVolume(Net)` | -17699 |
| 選擇權多空交易口數淨額 | `OptionsTradingVolume(Net)` | -19639 |
| 期貨多空交易契約金額淨額(千元) | `FuturesTradingValue(Net)(Thousands)` | -16945596 |
| 選擇權多空交易契約金額淨額(千元) | `OptionsTradingValue(Net)(Thousands)` | 324947 |
| 期貨多方未平倉口數 | `FuturesOpenInterest(Long)` | 154422 |
| 選擇權多方未平倉口數 | `OptionsOpenInterest(Long)` | 47369 |
| 期貨多方未平倉契約金額(千元) | `FuturesContractValueofOpenInterest(Long)(Thousands)` | 47311832 |
| 選擇權多方未平倉契約金額(千元) | `OptionsContractValueofOpenInterest(Long)(Thousands)` | 1539366 |
| 期貨空方未平倉口數 | `FuturesOpenInterest(Short)` | 298132 |
| 選擇權空方未平倉口數 | `OptionsOpenInterest(Short)` | 37623 |
| 期貨空方未平倉契約金額(千元) | `FuturesContractValueofOpenInterest(Short)(Thousands)` | 205152316 |
| 選擇權空方未平倉契約金額(千元) | `OptionsContractValueofOpenInterest(Short)(Thousands)` | 1148430 |
| 期貨多空未平倉口數淨額 | `FuturesOpenInterest(Net)` | -143710 |
| 選擇權多空未平倉口數淨額 | `OptionsOpenInterest(Net)` | 9746 |
| 期貨多空未平倉契約金額淨額(千元) | `FuturesContractValueofOpenInterest(Net)(Thousands)` | -157840484 |
| 選擇權多空未平倉契約金額淨額(千元) | `OptionsContractValueofOpenInterest(Net)(Thousands)` | 390936 |

### MarketDataOfMajorInstitutionalTradersDetailsOfFuturesContractsBytheDate

期貨市場三大法人-區分各期貨契約-依日期。涵蓋 2026-12-24（1 天），66 筆。[開啟](https://openapi.taifex.com.tw/v1/MarketDataOfMajorInstitutionalTradersDetailsOfFuturesContractsBytheDate)　已收：`export.v_daily_futures_institutional_positions`

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 日期 | `Date` | 20261224 |
| 商品名稱 | `ContractCode` | 臺股期貨 |
| 身份別 | `Item` | 自營商 |
| 多方交易口數 | `TradingVolume(Long)` | 1875 |
| 多方交易契約金額(千元) | `TradingValue(Long)(Thousands)` | 14285452 |
| 空方交易口數 | `TradingVolume(Short)` | 2521 |
| 空方交易契約金額(千元) | `TradingValue(Short)(Thousands)` | 19203176 |
| 多空交易口數淨額 | `TradingVolume(Net)` | -646 |
| 多空交易契約金額淨額(千元) | `TradingValue(Net)(Thousands)` | -4917724 |
| 多方未平倉口數 | `OpenInterest(Long)` | 1749 |
| 多方未平倉契約金額(千元) | `ContractValueofOpenInterest(Long)(Thousands)` | 13410658 |
| 空方未平倉口數 | `OpenInterest(Short)` | 4420 |
| 空方未平倉契約金額(千元) | `ContractValueofOpenInterest(Short)(Thousands)` | 33864014 |
| 多空未平倉口數淨額 | `OpenInterest(Net)` | -2671 |
| 多空未平倉契約金額淨額(千元) | `ContractValueofOpenInterest(Net)(Thousands)` | -20453356 |

### MarketDataOfMajorInstitutionalTradersDetailsOfFuturesContractsBytheWeek

期貨市場三大法人-區分各期貨契約-依週別。涵蓋 2026-12-21 起那一週，66 筆。[開啟](https://openapi.taifex.com.tw/v1/MarketDataOfMajorInstitutionalTradersDetailsOfFuturesContractsBytheWeek)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 開始日期 | `FromDate` | 20261221 |
| 結束日期 | `ToDate` | 20261224 |
| 商品名稱 | `ContractCode` | 臺股期貨 |
| 身份別 | `Item` | 自營商 |
| 多方交易口數 | `TradingVolume(Long)` | 13204 |
| 多方交易契約金額(千元) | `TradingValue(Long)(Thousands)` | 101799128 |
| 空方交易口數 | `TradingVolume(Short)` | 13610 |
| 空方交易契約金額(千元) | `TradingValue(Short)(Thousands)` | 105090422 |
| 多空交易口數淨額 | `TradingVolume(Net)` | -406 |
| 多空交易契約金額淨額(千元) | `TradingValue(Net)(Thousands)` | -3291294 |
| 多方未平倉口數 | `OpenInterest(Long)` | 1749 |
| 多方未平倉契約金額(千元) | `ContractValueofOpenInterest(Long)(Thousands)` | 13410658 |
| 空方未平倉口數 | `OpenInterest(Short)` | 4420 |
| 空方未平倉契約金額(千元) | `ContractValueofOpenInterest(Short)(Thousands)` | 33864014 |
| 多空未平倉口數淨額 | `OpenInterest(Net)` | -2671 |
| 多空未平倉契約金額淨額(千元) | `ContractValueofOpenInterest(Net)(Thousands)` | -20453356 |

### MarketDataOfMajorInstitutionalTradersDetailsOfOptionsContractsBytheDate

期貨市場三大法人-區分各選擇權契約-依日期。涵蓋 2026-12-24（1 天），15 筆。[開啟](https://openapi.taifex.com.tw/v1/MarketDataOfMajorInstitutionalTradersDetailsOfOptionsContractsBytheDate)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 日期 | `Date` | 20261224 |
| 商品名稱 | `ContractCode` | 臺指選擇權 |
| 身份別 | `Item` | 自營商 |
| 多方交易口數 | `TradingVolume(Long)` | 52851 |
| 多方交易契約金額(千元) | `TradingValue(Long)(Thousands)` | 725534 |
| 空方交易口數 | `TradingVolume(Short)` | 49014 |
| 空方交易契約金額(千元) | `TradingValue(Short)(Thousands)` | 583583 |
| 多空交易口數淨額 | `TradingVolume(Net)` | 3837 |
| 多空交易契約金額淨額(千元) | `TradingValue(Net)(Thousands)` | 141951 |
| 多方未平倉口數 | `OpenInterest(Long)` | 45910 |
| 多方未平倉契約金額(千元) | `ContractValueofOpenInterest(Long)(Thousands)` | 1498708 |
| 空方未平倉口數 | `OpenInterest(Short)` | 36542 |
| 空方未平倉契約金額(千元) | `ContractValueofOpenInterest(Short)(Thousands)` | 1093076 |
| 多空未平倉口數淨額 | `OpenInterest(Net)` | 9368 |
| 多空未平倉契約金額淨額(千元) | `ContractValueofOpenInterest(Net)(Thousands)` | 405632 |

### MarketDataOfMajorInstitutionalTradersDetailsOfOptionsContractsBytheWeek

期貨市場三大法人-區分各選擇權契約-依週別。涵蓋 2026-12-21 起那一週，15 筆。[開啟](https://openapi.taifex.com.tw/v1/MarketDataOfMajorInstitutionalTradersDetailsOfOptionsContractsBytheWeek)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 開始日期 | `FromDate` | 20261221 |
| 結束日期 | `ToDate` | 20261224 |
| 商品名稱 | `ContractCode` | 臺指選擇權 |
| 身份別 | `Item` | 自營商 |
| 多方交易口數 | `TradingVolume(Long)` | 293420 |
| 多方交易契約金額(千元) | `TradingValue(Long)(Thousands)` | 3164293 |
| 空方交易口數 | `TradingVolume(Short)` | 313295 |
| 空方交易契約金額(千元) | `TradingValue(Short)(Thousands)` | 2845593 |
| 多空交易口數淨額 | `TradingVolume(Net)` | -19875 |
| 多空交易契約金額淨額(千元) | `TradingValue(Net)(Thousands)` | 318700 |
| 多方未平倉口數 | `OpenInterest(Long)` | 45910 |
| 多方未平倉契約金額(千元) | `ContractValueofOpenInterest(Long)(Thousands)` | 1498708 |
| 空方未平倉口數 | `OpenInterest(Short)` | 36542 |
| 空方未平倉契約金額(千元) | `ContractValueofOpenInterest(Short)(Thousands)` | 1093076 |
| 多空未平倉口數淨額 | `OpenInterest(Net)` | 9368 |
| 多空未平倉契約金額淨額(千元) | `ContractValueofOpenInterest(Net)(Thousands)` | 405632 |

### MarketDataOfMajorInstitutionalTradersDetailsOfCallsAndPutsBytheDate

期貨市場三大法人-選擇權買賣權分計-依日期。涵蓋 2026-12-24（1 天），30 筆。[開啟](https://openapi.taifex.com.tw/v1/MarketDataOfMajorInstitutionalTradersDetailsOfCallsAndPutsBytheDate)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 日期 | `Date` | 20261224 |
| 商品名稱 | `ContractCode` | 臺指選擇權 |
| 買賣權別 | `CallPut` | CALL |
| 身份別 | `Item` | 自營商 |
| 買方交易口數 | `TradingVolume(Long)` | 21677 |
| 買方交易契約金額(千元) | `TradingValue(Long)(Thousands)` | 303564 |
| 賣方交易口數 | `TradingVolume(Short)` | 20767 |
| 賣方交易契約金額(千元) | `TradingValue(Short)(Thousands)` | 252948 |
| 交易口數買賣淨額 | `TradingVolume(Net)` | 910 |
| 交易契約金額買賣淨額(千元) | `TradingValue(Net)(Thousands)` | 50616 |
| 買方未平倉口數 | `OpenInterest(Long)` | 28138 |
| 買方未平倉契約金額(千元) | `ContractValueofOpenInterest(Long)(Thousands)` | 961132 |
| 賣方未平倉口數 | `OpenInterest(Short)` | 22341 |
| 賣方未平倉契約金額(千元) | `ContractValueofOpenInterest(Short)(Thousands)` | 388899 |
| 未平倉口數買賣淨額 | `OpenInterest(Net)` | 5797 |
| 未平倉契約金額買賣淨額(千元) | `ContractValueofOpenInterest(Net)(Thousands)` | 572233 |

### MarketDataOfMajorInstitutionalTradersDetailsOfCallsAndPutsBytheWeek

期貨市場三大法人-選擇權買賣權分計-依週別。涵蓋 2026-12-21 起那一週，30 筆。[開啟](https://openapi.taifex.com.tw/v1/MarketDataOfMajorInstitutionalTradersDetailsOfCallsAndPutsBytheWeek)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 開始日期 | `FromDate` | 20261221 |
| 結束日期 | `ToDate` | 20261224 |
| 商品名稱 | `ContractCode` | 臺指選擇權 |
| 買賣權別 | `CallPut` | CALL |
| 身份別 | `Item` | 自營商 |
| 買方交易口數 | `TradingVolume(Long)` | 151715 |
| 買方交易契約金額(千元) | `TradingValue(Long)(Thousands)` | 1583285 |
| 賣方交易口數 | `TradingVolume(Short)` | 179746 |
| 賣方交易契約金額(千元) | `TradingValue(Short)(Thousands)` | 1415904 |
| 交易口數買賣淨額 | `TradingVolume(Net)` | -28031 |
| 交易契約金額買賣淨額(千元) | `TradingValue(Net)(Thousands)` | 167381 |
| 買方未平倉口數 | `OpenInterest(Long)` | 28138 |
| 買方未平倉契約金額(千元) | `ContractValueofOpenInterest(Long)(Thousands)` | 961132 |
| 賣方未平倉口數 | `OpenInterest(Short)` | 22341 |
| 賣方未平倉契約金額(千元) | `ContractValueofOpenInterest(Short)(Thousands)` | 388899 |
| 未平倉口數買賣淨額 | `OpenInterest(Net)` | 5797 |
| 未平倉契約金額買賣淨額(千元) | `ContractValueofOpenInterest(Net)(Thousands)` | 572233 |

### DailyOptionsDelta

選擇權每日Delta值。沒有日期欄，8,614 筆。[開啟](https://openapi.taifex.com.tw/v1/DailyOptionsDelta)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 契約 | `Contract` | CAO |
| 買賣權 | `CallPut` | 買權 |
| 到期月份(週別) | `ContractMonth(Week)` | 202612W5 |
| 履約價格 | `StrikePrice` | 155.0 |
| Delta值 | `Delta` | 0.9520 |
| 契約到期日 | `ContractSettlementDay` | 20261230 |

### PutCallRatio

臺指選擇權Put/Call比。涵蓋 2026-11-24～2026-12-24（23 天），23 筆。[開啟](https://openapi.taifex.com.tw/v1/PutCallRatio)　已收：`export.v_daily_taiex_option_put_call_ratios`

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 日期 | `Date` | 20261224 |
| 賣權成交量 | `PutVolume` | 133483 |
| 買權成交量 | `CallVolume` | 106583 |
| 買賣權成交量比率% | `PutCallVolumeRatio%` | 125.24 |
| 賣權未平倉量 | `PutOI` | 57700 |
| 買權未平倉量 | `CallOI` | 96253 |
| 買賣權未平倉量比率% | `PutCallOIRatio%` | 59.95 |

### OpenInterestOfLargeTradersFutures

期貨大額交易人未沖銷部位資料。涵蓋 2026-12-24（1 天），1,414 筆。[開啟](https://openapi.taifex.com.tw/v1/OpenInterestOfLargeTradersFutures)　已收：`export.v_daily_futures_large_trader_positions`

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 日期 | `Date` | 20261224 |
| 契約 | `Contract` | BRF |
| 商品名稱(契約名稱) | `ContractName` | 布蘭特原油期貨 |
| 到期月份(週別) | `SettlementMonth` | 202702 |
| 交易人類別 | `TypeOfTraders` | 0 |
| 前五大交易人買方數量 | `Top5Buy` | 20 |
| 前五大交易人賣方數量 | `Top5Sell` | 20 |
| 前十大交易人買方數量 | `Top10Buy` | 20 |
| 前十大交易人賣方數量 | `Top10Sell` | 20 |
| 全市場未沖銷部位數 | `OIOfMarket` | 20 |

### OpenInterestOfLargeTradersOptions

選擇權大額交易人未沖銷部位資料。涵蓋 2026-12-24（1 天），320 筆。[開啟](https://openapi.taifex.com.tw/v1/OpenInterestOfLargeTradersOptions)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 日期 | `Date` | 20261224 |
| 契約 | `Contract` | CA |
| 商品名稱(契約名稱) | `ContractName` | 南亞 |
| 買賣權 | `CallPut` | 買權 |
| 到期月份(週別) | `SettlementMonth` | 666666 |
| 交易人類別 | `TypeOfTraders` | 0 |
| 前五大交易人買方數量 | `Top5Buy` | 0 |
| 前五大交易人賣方數量 | `Top5Sell` | 0 |
| 前十大交易人買方數量 | `Top10Buy` | 0 |
| 前十大交易人賣方數量 | `Top10Sell` | 0 |
| 全市場未沖銷部位數 | `OIOfMarket` | 0 |

### va01

每日股價指數類選擇權未平倉量增減。涵蓋 2026-12-24（1 天），1 筆。[開啟](https://openapi.taifex.com.tw/v1/va01)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 日期 | `Date` | 20261224 |
| 股價指數類選擇權未沖銷契約量 | `OpenInterest` | 154025 |
| 前一日期 | `PreviousDay` | 20261223 |
| 前一日股價指數類選擇權未沖銷契約量 | `PreviousDayOpenInterest` | 105651 |
| 未平倉量增減 | `Change` | 48374 |

### va02

每日個股選擇權未平倉量增減(區分股票與ETF)。涵蓋 2026-12-24（1 天），2 筆。[開啟](https://openapi.taifex.com.tw/v1/va02)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 日期 | `Date` | 20261224 |
| 股票/ETF選擇權(契約) | `ContractType` | STC |
| 個股選擇權未平倉量 | `OpenInterest` | 2057 |
| 前一日期 | `PreviousDay` | 20261223 |
| 前一日個股選擇權未平倉量 | `PreviousDayOpenInterest` | 1874 |
| 未平倉量增減 | `Change` | 183 |

### va03

每日商品類選擇權未平倉量增減。涵蓋 2026-12-24（1 天），1 筆。[開啟](https://openapi.taifex.com.tw/v1/va03)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 日期 | `Date` | 20261224 |
| 商品類選擇權未平倉量 | `OpenInterest` | 958 |
| 前一日期 | `PreviousDay` | 20261223 |
| 前一日商品類選擇權未平倉量 | `PreviousDayOpenInterest` | 953 |
| 未平倉量增減 | `Change` | 5 |

### BlockTradeContinuousMatchingSingleOrder

鉅額交易逐筆撮合之單式委託成交。涵蓋 2026-05-28（1 天），1 筆。[開啟](https://openapi.taifex.com.tw/v1/BlockTradeContinuousMatchingSingleOrder)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 日期 | `Date` | 20260528 |
| 契約 | `Contract` | CDF |
| 到期月份(週別) | `ContractMonth(Week)` | 202609 |
| 履約價格 | `StrikePrice` | - |
| 買/賣權 | `CallPut` | - |
| 成交價格 | `TradePrice` | 2360 |
| 成交數量 | `Volume` | 200 |
| 交易時段 | `TradingSession` | 一般 |

### BlockTradeContinuousMatchingCombinationOrder

鉅額交易逐筆撮合之組合式委託成交。涵蓋 2018-01-17（1 天），2 筆。[開啟](https://openapi.taifex.com.tw/v1/BlockTradeContinuousMatchingCombinationOrder)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 組合式序號 | `No` | C1 |
| 日期 | `Date` | 20180117 |
| 契約數 | `NumberOfContracts` | 2 |
| 交易時段 | `TradingSession` | 一般 |
| 子序號 | `SubNo` | 1 |
| 契約 | `Contract` | TX |
| 到期月份(週別) | `ContractMonth(Week)` | 201801 |
| 履約價格 | `StrikePrice` | - |
| 買/賣權 | `CallPut` | - |
| 成交價格 | `TradePrice` | 10971 |
| 成交數量 | `Volume` | 540 |

### BlockTradeNegotiation

期貨市場鉅額交易議價申報成交。涵蓋 2026-12-24（1 天），3 筆。[開啟](https://openapi.taifex.com.tw/v1/BlockTradeNegotiation)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 組合式序號 | `No` | C1 |
| 日期 | `Date` | 20261224 |
| 契約數 | `NumberOfContracts` | 3 |
| 交易時段 | `TradingSession` | 一般 |
| 子序號 | `SubNo` | 1 |
| 契約 | `Contract` | TX |
| 到期月份(週別) | `ContractMonth(Week)` | 202701 |
| 履約價格 | `StrikePrice` | - |
| 買/賣權 | `CallPut` | - |
| 成交價格 | `TradePrice` | 38200 |
| 成交數量 | `Volume` | 1 |

### BlockTrade

期貨市場鉅額交易各商品成交資訊。涵蓋 2026-12-24（1 天），3 筆。[開啟](https://openapi.taifex.com.tw/v1/BlockTrade)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 交易日期 | `Date` | 20261224 |
| 契約 | `Contract` | TX |
| 到期月份(週別) | `ContractMonth(Week)` | 202701 |
| 履約價格 | `StrikePrice` | - |
| 買/賣權 | `CallPut` | - |
| 成交數量 | `Volume` | 1 |
| 最高價格 | `HighestPrice` | 38200 |
| 最低價格 | `LowestPrice` | 38200 |
| 交易時段 | `TradingSession` | 一般 |

### BTContinuousMatchingSingleOrderFutures

鉅額交易逐筆撮合之單式委託成交-期貨商品。涵蓋 2026-05-28（1 天），1 筆。[開啟](https://openapi.taifex.com.tw/v1/BTContinuousMatchingSingleOrderFutures)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 日期 | `Date` | 20260528 |
| 商品代碼 | `Contract` | CDF |
| 到期月份(週別) | `ContractMonth(Week)` | 202609 |
| 成交價格 | `TradePrice` | 2360 |
| 成交數量 | `Volume` | 200 |

### BTContinuousMatchingSingleOrderOptions

鉅額交易逐筆撮合之單式委託成交-選擇權商品。涵蓋 2012-12-14（1 天），1 筆。[開啟](https://openapi.taifex.com.tw/v1/BTContinuousMatchingSingleOrderOptions)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 日期 | `Date` | 20121214 |
| 商品代碼 | `Contract` | TXO |
| 到期月份(週別) | `ContractMonth(Week)` | 201302 |
| 履約價格 | `StrikePrice` | 7800 |
| 買/賣權 | `CallPut` | 賣權 |
| 成交價格 | `TradePrice` | 245 |
| 成交數量 | `Volume` | 500 |

### BTDailyTradeInformationFutures

鉅額交易各商品成交資訊-期貨商品。涵蓋 2026-12-24（1 天），1 筆。[開啟](https://openapi.taifex.com.tw/v1/BTDailyTradeInformationFutures)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 日期 | `Date` | 20261224 |
| 商品代碼 | `Contract` | TXF |
| 到期月份(週別) | `ContractMonth(Week)` | 202701 |
| 成交數量 | `Volume` | 1 |
| 最高價格 | `HighestPrice` | 38200 |
| 最低價格 | `LowestPrice` | 38200 |

### BTDailyTradeInformationOptions

鉅額交易各商品成交資訊-選擇權商品。涵蓋 2026-12-24（1 天），2 筆。[開啟](https://openapi.taifex.com.tw/v1/BTDailyTradeInformationOptions)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 日期 | `Date` | 20261224 |
| 商品代碼 | `Contract` | TXO |
| 到期月份(週別) | `ContractMonth(Week)` | 202701 |
| 履約價格 | `StrikePrice` | 39300 |
| 買/賣權 | `Call/Put` | 買權 |
| 成交數量 | `Volume` | 433 |
| 最高價格 | `HighestPrice` | 965 |
| 最低價格 | `LowestPrice` | 965 |

### DailySummaryOfBlockTradeFutures

鉅額交易成交量統計-期貨商品。涵蓋 2026-12-24（1 天），1 筆。[開啟](https://openapi.taifex.com.tw/v1/DailySummaryOfBlockTradeFutures)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 日期 | `Date` | 20261224 |
| 商品代碼 | `ProductCategory` | TXF |
| 成交口數 | `Volume` | 1 |
| 市佔率% | `MarketShare%` | 0 |

### DailySummaryOfBlockTradeOptions

鉅額交易成交量統計-選擇權商品。涵蓋 2026-12-24（1 天），1 筆。[開啟](https://openapi.taifex.com.tw/v1/DailySummaryOfBlockTradeOptions)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 日期 | `Date` | 20261224 |
| 商品代碼 | `ProductCategory` | TXO |
| 成交口數 | `Volume` | 869 |
| 市佔率% | `MarketShare%` | 0.36 |

### FinalSettlementPrice

期貨商品最後結算價。涵蓋 2025-07-11～2025-12-05（13 天），392 筆。[開啟](https://openapi.taifex.com.tw/v1/FinalSettlementPrice)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 最後結算日 | `TheFinalSettlementDay` | 20251205 |
| 契約月份 | `DeliveryMonth` | 202512F1 |
| 商品代號 | `Contract` | TXO |
| 商品名稱 | `ContractName` | 臺指選擇權 |
| 最後結算價 | `TheFinalSettlementPrice` | 27892 |

### FinalSettlementPriceFutures

最後結算價-期貨商品。涵蓋 2026-12-23（1 天），1 筆。[開啟](https://openapi.taifex.com.tw/v1/FinalSettlementPriceFutures)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 到期日 | `TheFinalSettlementDay` | 20261223 |
| 商品代號 | `Contract` | TX/TMF |
| 商品名稱 | `ContractName` | 臺股期貨/微型臺指期貨 |
| 契約月份 | `ContractDeliveryMonth` | 202612W4 |
| 最後結算價 | `TheFinalSettlementPrice` | 37336 |

### FinalSettlementPriceOptions

最後結算價-選擇權商品。涵蓋 2026-12-23（1 天），8 筆。[開啟](https://openapi.taifex.com.tw/v1/FinalSettlementPriceOptions)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 到期日 | `TheFinalSettlementDay` | 20261223 |
| 商品代號 | `Contract` | CAO |
| 商品名稱 | `ContractName` |  |
| 契約月份 | `ContractDeliveryMonth` | 202612W4 |
| 最後結算價 | `TheFinalSettlementPrice` | 183.04 |

### FinalSettlementPriceSSF

最後結算價-股票期貨。涵蓋 2026-12-16（1 天），349 筆。[開啟](https://openapi.taifex.com.tw/v1/FinalSettlementPriceSSF)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 到期日 | `TheFinalSettlementDay` | 20261216 |
| 商品代號 | `Contract` | CAF |
| 商品名稱 | `ContractName` | 南亞期貨 |
| 契約月份 | `ContractDeliveryMonth` | 202612 |
| 最後結算價 | `TheFinalSettlementPrice` | 195.37 |

### FinalSettlementPriceSSO

最後結算價-股票選擇權。涵蓋 2026-12-23（1 天），7 筆。[開啟](https://openapi.taifex.com.tw/v1/FinalSettlementPriceSSO)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 到期日 | `TheFinalSettlementDay` | 20261223 |
| 商品代號 | `Contract` | CAO |
| 商品名稱 | `ContractName` | 南亞選擇權 |
| 契約月份 | `ContractDeliveryMonth` | 202612W4 |
| 最後結算價 | `TheFinalSettlementPrice` | 183.04 |

### FinalSettlementPriceIndexFutures

最後結算價-股價指數類（指數期貨）。涵蓋 2026-12-23（1 天），1 筆。[開啟](https://openapi.taifex.com.tw/v1/FinalSettlementPriceIndexFutures)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 到期日 | `TheFinalSettlementDay` | 20261223 |
| 商品代號 | `Contract` | TX/MTX/TMF |
| 商品名稱 | `ContractName` | 臺股期貨/小型臺指期貨/微型臺指期貨 |
| 契約月份 | `ContractDeliveryMonth` | 202612W4 |
| 最後結算價 | `TheFinalSettlementPrice` | 37336 |

### FinalSettlementPriceIndexOptions

最後結算價-股價指數類（指數選擇權）。涵蓋 2026-12-23（1 天），1 筆。[開啟](https://openapi.taifex.com.tw/v1/FinalSettlementPriceIndexOptions)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 到期日 | `TheFinalSettlementDay` | 20261223 |
| 商品代號 | `Contract` | TXO |
| 商品名稱 | `ContractName` | 臺指選擇權 |
| 契約月份 | `ContractDeliveryMonth` | 202612W4 |
| 最後結算價 | `TheFinalSettlementPrice` | 37336 |

### FinalSettlementPriceIR

最後結算價-利率類。涵蓋 2019-09-11（1 天），1 筆。[開啟](https://openapi.taifex.com.tw/v1/FinalSettlementPriceIR)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 到期日 | `TheFinalSettlementDay` | 20190911 |
| 商品代號 | `Contract` | GBF |
| 商品名稱 | `ContractName` | 公債期貨 |
| 契約月份 | `ContractDeliveryMonth` | 201909 |
| 最後結算價 | `TheFinalSettlementPrice` | 119.44 |

### FinalSettlementPriceGold

最後結算價-商品類。涵蓋 2026-12-02（1 天），1 筆。[開啟](https://openapi.taifex.com.tw/v1/FinalSettlementPriceGold)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 到期日 | `TheFinalSettlementDay` | 20261202 |
| 商品代號 | `Contract` | BRF |
| 商品名稱 | `ContractName` | 布蘭特原油期貨 |
| 契約月份 | `ContractDeliveryMonth` | 202701 |
| 最後結算價 | `TheFinalSettlementPrice` | 3149.24 |

### FinalSettlementPriceFx

最後結算價-匯率類。涵蓋 2026-12-14（1 天），6 筆。[開啟](https://openapi.taifex.com.tw/v1/FinalSettlementPriceFx)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 到期日 | `TheFinalSettlementDay` | 20261214 |
| 商品代號 | `Contract` | RHF |
| 商品名稱 | `ContractName` | 美元兌人民幣期貨 |
| 契約月份 | `ContractDeliveryMonth` | 202612 |
| 最後結算價 | `TheFinalSettlementPrice` | 6.686 |

### SettledPositionsOfContractsOnExpirationDate

到期契約履約交割。涵蓋 2026-10-02～2026-12-23（15 天），732 筆。[開啟](https://openapi.taifex.com.tw/v1/SettledPositionsOfContractsOnExpirationDate)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 最後結算日期 | `TheFinalSettlementDay` | 20261223 |
| 契約月份(到期月份) | `DeliveryMonth` | 202612W4 |
| 商品名稱 | `ContractName` | 小型臺指 |
| 商品代號 | `Contract` | MTX |
| 買方到期部位數 | `Long` | 434 |
| 賣方到期部位數 | `Short` | 434 |

### SettledPositionsFutures

到期契約履約交割-期貨商品。涵蓋 2026-12-23（1 天），1 筆。[開啟](https://openapi.taifex.com.tw/v1/SettledPositionsFutures)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 最後結算日期 | `TheFinalSettlementDay` | 20261223 |
| 契約月份(到期月份) | `ContractDeliveryMonth` | 202612W4 |
| 商品名稱 | `ContractName` | 小型臺指 |
| 商品代號 | `Contract` | MTX |
| 買方到期部位數 | `Long(lot)` | 434 |
| 賣方到期部位數 | `Short(lot)` | 434 |

### SettledPositionsOptions

到期契約履約交割-選擇權商品。涵蓋 2026-12-23（1 天），18 筆。[開啟](https://openapi.taifex.com.tw/v1/SettledPositionsOptions)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 最後結算日期 | `TheFinalSettlementDay` | 20261223 |
| 契約月份(到期月份) | `ContractDeliveryMonth` | 202612 |
| 商品名稱 | `ContractName` | 鴻海選擇權 |
| 商品代號(契約) | `Contract` | DHO |
| 買賣權別 | `Call/Put` | 買權 |
| 到期未沖銷部位數 | `OIAtTheMaturityDate(Lot)` | 47 |
| 到期價內未沖銷部位數 | `OIOfIn-the-MoneyAtTheMaturityDate(Lot)` | 4 |
| 到期價內放棄履約部位數 | `AbandonedOIofIn-the-MoneyAtTheMaturityDate(Lot)` | 0 |
| 實際履約部位數 | `ActualExecutedOI(Lot)` | 4 |

### SettledPositionsIndexFutures

到期契約履約交割-股價指數類（指數期貨）。涵蓋 2026-12-23（1 天），1 筆。[開啟](https://openapi.taifex.com.tw/v1/SettledPositionsIndexFutures)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 最後結算日期 | `TheFinalSettlementDay` | 20261223 |
| 契約月份(到期月份) | `ContractDeliveryMonth` | 202612W4 |
| 商品名稱 | `ContractName` | 小型臺指 |
| 商品代號(契約) | `Contract` | MTX |
| 買方到期部位數 | `Long(lot)` | 434 |
| 賣方到期部位數 | `Short(lot)` | 434 |

### SettledPositionsIndexOptions

到期契約履約交割-股價指數類（指數選擇權）。涵蓋 2026-12-23（1 天），2 筆。[開啟](https://openapi.taifex.com.tw/v1/SettledPositionsIndexOptions)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 最後結算日期 | `TheFinalSettlementDay` | 20261223 |
| 契約月份(到期月份) | `ContractDeliveryMonth` | 202612W4 |
| 商品名稱 | `ContractName` | 臺指選擇權 |
| 商品代號(契約) | `Contract` | TXO |
| 買賣權別 | `Call/Put` | 買權 |
| 到期未沖銷部位數 | `OIAtTheMaturityDate(Lot)` | 137338 |
| 到期價內未沖銷部位數 | `OIOfIn-the-MoneyAtTheMaturityDate(Lot)` | 7072 |
| 到期價內放棄履約部位數 | `AbandonedOIofIn-the-MoneyAtTheMaturityDate(Lot)` | 0 |
| 實際履約部位數 | `ActualExecutedOI(Lot)` | 7072 |

### SettledPositionsSSF

到期契約履約交割-股票類（股票期貨）。涵蓋 2026-12-16（1 天），349 筆。[開啟](https://openapi.taifex.com.tw/v1/SettledPositionsSSF)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 最後結算日期 | `TheFinalSettlementDay` | 20261216 |
| 契約月份(到期月份) | `ContractDeliveryMonth` | 202612 |
| 商品名稱 | `ContractName` | 南亞期貨 |
| 商品代號(契約) | `Contract` | CAF |
| 買方到期部位數 | `Long(lot)` | 1315 |
| 賣方到期部位數 | `Short(lot)` | 1315 |

### SettledPositionsSSO

到期契約履約交割-股票類（股票選擇權）。涵蓋 2026-12-23（1 天），14 筆。[開啟](https://openapi.taifex.com.tw/v1/SettledPositionsSSO)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 最後結算日期 | `TheFinalSettlementDay` | 20261223 |
| 契約月份(到期月份) | `ContractDeliveryMonth` | 202612 |
| 商品名稱 | `ContractName` | 南亞選擇權 |
| 商品代號(契約) | `Contract` | CAO |
| 買賣權別 | `Call/Put` | 買權 |
| 到期未沖銷部位數 | `OIAtTheMaturityDate(Lot)` | 20 |
| 到期價內未沖銷部位數 | `OIOfIn-the-MoneyAtTheMaturityDate(Lot)` | 0 |
| 到期價內放棄履約部位數 | `AbandonedOIofIn-the-MoneyAtTheMaturityDate(Lot)` | 0 |
| 實際履約部位數 | `ActualExecutedOI(Lot)` | 0 |

### SettledPositionsIR

到期契約履約交割-利率類。涵蓋 2019-09-11（1 天），1 筆。[開啟](https://openapi.taifex.com.tw/v1/SettledPositionsIR)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 最後結算日 | `TheFinalSettlementDay` | 20190911 |
| 契約月份 | `ContractDeliveryMonth` | 201909 |
| 商品名稱 | `ContractName` | 十年期公債期貨 |
| 商品代號 | `Contract` | GBF |
| 買方到期部位數 | `Long(lot)` | 0 |
| 賣方到期部位數 | `Short(lot)` | 0 |

### SettledPositionsGold

到期契約履約交割-商品類。涵蓋 2026-10-29（1 天），4 筆。[開啟](https://openapi.taifex.com.tw/v1/SettledPositionsGold)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 最後結算日期 | `TheFinalSettlementDay` | 20261029 |
| 契約月份(到期月份) | `ContractDeliveryMonth` | 202610 |
| 商品名稱 | `ContractName` | 黃金期貨 |
| 商品代號(契約) | `Contract` | GDF |
| 買賣權別 | `Call/Put` |  |
| 期貨現金交割買方到期部位數 | `CashSettlementLong(lot)` | 208 |
| 期貨現金交割賣方到期部位數 | `CashSettlementShort(lot)` | 208 |
| 到期未沖銷部位數 | `OIAtTheMaturityDate(Lot)` |  |
| 到期現金交割價內未沖銷部位數 | `CashSettlementOIOfIn-the-MoneyAtTheMaturityDate(Lot)` |  |
| 到期現金交割價內放棄履約部位數 | `CashSettlementAbandonedOIOfIn-the-MoneyAtTheMaturityDate(Lot)` |  |
| 現金交割實際履約部位數 | `CashSettlementActualExecutedOI(Lot)` |  |
| 轉現貨部位數 | `PhysicalDelivery(lot)` | 0 |

### SettledPositionsFX

到期契約履約交割-匯率類。涵蓋 2022-09-21～2026-12-14（2 天），22 筆。[開啟](https://openapi.taifex.com.tw/v1/SettledPositionsFX)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 最後結算日期 | `TheFinalSettlementDay` | 20261214 |
| 契約月份(到期月份) | `ContractDeliveryMonth` | 202612 |
| 商品名稱 | `ContractName` | 美元兌人民幣期貨 |
| 商品代號(契約) | `Contract` | RHF |
| 買賣權別 | `Call/Put` |  |
| 買方到期部位數 | `Long(lot)` | 51 |
| 賣方到期部位數 | `Short(lot)` | 51 |
| 到期未沖銷部位數 | `OIAtTheMaturityDate(Lot)` |  |
| 到期價內未沖銷部位數 | `OIOfIn-the-MoneyAtTheMaturityDate(Lot)` |  |
| 到期價內放棄履約部位數 | `AbandonedOIOfIn-the-MoneyAtTheMaturityDate(Lot)` |  |
| 實際履約部位數 | `ActualExecutedOI(Lot)` |  |

### SettledPositionsFXFutures

到期契約履約交割-匯率期貨類。涵蓋 2026-12-14（1 天），6 筆。[開啟](https://openapi.taifex.com.tw/v1/SettledPositionsFXFutures)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 最後結算日 | `TheFinalSettlementDay` | 20261214 |
| 契約月份(到期月份) | `ContractDeliveryMonth` | 202612 |
| 商品名稱 | `ContractName` | 美元兌人民幣期貨 |
| 商品代號 | `Contract` | RHF |
| 買方到期部位數量 | `Long(lot)` | 51 |
| 賣方到期部位數量 | `Short(lot)` | 51 |

### FuturesAndOptionsFeeSchedule

期交所期貨暨選擇權商品相關費用表。沒有日期欄，38 筆。[開啟](https://openapi.taifex.com.tw/v1/FuturesAndOptionsFeeSchedule)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 商品 | `Contract` | TX |
| 交易經手費 | `TransactionFee` | 12 |
| 結算手續費 | `ClearingFee` | 8 |
| 交割手續費 | `SettlementFee` | 8 |
| 期貨交易稅率 | `FuturesTransactionTaxRate` | 0.00002 |

### IndexFuturesAndOptionsMargining

期貨保證金一覽表-股價指數類。涵蓋 2026-12-24（1 天），31 筆。[開啟](https://openapi.taifex.com.tw/v1/IndexFuturesAndOptionsMargining)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 商品別 | `Contract` | 臺股期貨 |
| 結算保證金 | `ClearingMargin` | 519000 |
| 維持保證金 | `MaintenanceMargin` | 538000 |
| 原始保證金 | `InitialMargin` | 701000 |
| 日期 | `Date` | 20261224 |

### InterestRateFuturesMargining

保證金一覽表-利率類。涵蓋 2019-09-11（1 天），1 筆。[開啟](https://openapi.taifex.com.tw/v1/InterestRateFuturesMargining)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 商品別 | `Contract` | GBF |
| 結算保證金 | `ClearingMargin` | 34000 |
| 維持保證金 | `MaintenanceMargin` | 36000 |
| 原始保證金 | `InitialMargin` | 46000 |
| 日期 | `Date` | 20190911 |

### GoldFuturesAndOptionsMargining

期貨保證金一覽表-商品類。涵蓋 2026-12-24（1 天），6 筆。[開啟](https://openapi.taifex.com.tw/v1/GoldFuturesAndOptionsMargining)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 商品別 | `Contract` | 黃金期貨 |
| 結算保證金 | `ClearingMargin` | 410 |
| 維持保證金 | `MaintenanceMargin` | 430 |
| 原始保證金 | `InitialMargin` | 560 |
| 日期 | `Date` | 20261224 |

### SingleStockFuturesMargining

期貨保證金一覽表-股票類。涵蓋 2026-12-24（1 天），300 筆。[開啟](https://openapi.taifex.com.tw/v1/SingleStockFuturesMargining)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 股票期貨英文代碼 | `Contract` | CAF |
| 股票期貨標的證券代號 | `UnderlyingSecurityCode` | 1303 |
| 股票期貨中文簡稱 | `ContractName` | 南亞期貨 |
| 股票期貨標的證券 | `UnderlyingOfSingleStockFutures` | 南亞塑膠工業股份有限公司 |
| 保證金所屬級距 | `GroupLevel` | 級距3 |
| 結算保證金適用比例 | `ClearingMarginRate` | 15.00% |
| 維持保證金適用比例 | `MaintenanceMarginRate` | 15.53% |
| 原始保證金適用比例 | `InitialMarginRate` | 20.25% |
| 日期 | `Date` | 20261224 |

### SingleStockFuturesETFMargining

期貨保證金一覽表-股票類(ETF)。涵蓋 2026-12-24（1 天），27 筆。[開啟](https://openapi.taifex.com.tw/v1/SingleStockFuturesETFMargining)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 股票期貨英文代碼 | `Contract` | NYF |
| 股票期貨標的證券代號 | `UnderlyingSecurityCode` | 0050 |
| 股票期貨中文簡稱 | `ContractName` | 元大台灣50ETF期貨 |
| 股票期貨標的證券 | `UnderlyingOfSingleStockFutures` | 元大台灣卓越50證券投資信託基金 |
| 結算保證金 | `ClearingMargin` | 64000 |
| 維持保證金 | `MaintenanceMargin` | 67000 |
| 原始保證金 | `InitialMargin` | 87000 |
| 日期 | `Date` | 20261224 |

### AcceptableCollateralGovernmentBonds

期貨市場有價證券保證金之可抵繳標的-公債。涵蓋 2026-12-28（1 天），149 筆。[開啟](https://openapi.taifex.com.tw/v1/AcceptableCollateralGovernmentBonds)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 日期 | `Date` | 20261228 |
| 公債代號 | `Code` | A00102 |
| 公債名稱 | `Name` | 100央債甲2 |
| 交易幣別 | `DenominatedCurrency` | TWD |

### AcceptableCollateralInternationalBonds

期貨市場有價證券保證金之可抵繳標的-國際債。涵蓋 2026-12-28（1 天），792 筆。[開啟](https://openapi.taifex.com.tw/v1/AcceptableCollateralInternationalBonds)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 日期 | `Date` | 20261228 |
| 國際債代號 | `InternationalBondCode` | F00226 |
| 國際債名稱 | `ShortName` | P22CABEI1 |
| 交易幣別 | `Currency` | USD |

### AcceptableCollateralStock

期貨市場有價證券保證金之可抵繳標的-股票(含ETF)。涵蓋 2026-12-28（1 天），275 筆。[開啟](https://openapi.taifex.com.tw/v1/AcceptableCollateralStock)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 日期 | `Date` | 20261228 |
| 股票代號 | `StockId` | 0050 |
| 股票名稱 | `StockName` | 元大台灣50 |

### FXFuturesAndOptionsMargining

保證金一覽表-匯率類。涵蓋 2026-12-24（1 天），6 筆。[開啟](https://openapi.taifex.com.tw/v1/FXFuturesAndOptionsMargining)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 商品別 | `Contracts` | 小型美元兌人民幣期貨 |
| 結算保證金 | `ClearingMargin` | 2200 |
| 維持保證金 | `MaintenanceMargin` | 2280 |
| 原始保證金 | `InitialMargin` | 2970 |
| 日期 | `Date` | 20261224 |

### AcceptableCollateralLogStock

有價證券保證金之可抵繳標的增刪紀錄(股票類含ETF)。涵蓋 2026-08-19～2026-12-17（12 天），15 筆。[開啟](https://openapi.taifex.com.tw/v1/AcceptableCollateralLogStock)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 日期 | `Date` | 20260819 |
| 股票代號 | `StockId` | 5371 |
| 股票名稱 | `StockName` | 中光電 |
| 異動別 | `New/Delete` | 刪除 |

### productsExemptedAH

盤後交易時段指定豁免及非豁免代為沖銷商品。涵蓋 2026-12-24（1 天），26 筆。[開啟](https://openapi.taifex.com.tw/v1/productsExemptedAH)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 中文簡稱 | `Products` | 臺股期貨 |
| 商品契約代號 | `TickerSymbol` | TX |
| 是否為盤後交易時段豁免代為沖銷商品 | `IsProductsExemptedFromLiquidationOnBehalfOfAPrincipalInTheAfterHourSession` | 是 |
| 日期 | `Date` | 20261224 |

### SSFAdjustedInfo

股票期貨/選擇權調整型契約資訊內容。涵蓋 2026-12-24（1 天），15 筆。[開啟](https://openapi.taifex.com.tw/v1/SSFAdjustedInfo)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 日期 | `Date` | 20261224 |
| 商品代碼 | `Contract` | CDA |
| 標的證券代號 | `StockCode` | 2330 |
| 標的簡稱 | `ContractName` | 台積電 |
| 標的類別 | `TWSEStock/TPExStock/TWSEETF` | 上市普通股 |
| 商品類別 | `Futures/Options` | 股票選擇權 |
| 約定標的物證券股數 | `UnderlyingSecurityShares` | 2000 |
| 約定標的物配發之現金股利 | `UnderlyingSecurityDistributionofCashDividends` | 14000 |
| 約定標的物優先參與現金增資之相當價值 | `UnderlyingSecurityFairValueOfPreemptiveRightsToParticipateInCashCapitalIncrease` | 0 |
| 存續到期月份 | `DeliveryMonths` | 202701 |

### SSFRefferedOpeningPriceAh

股票期貨調整開盤參考價(盤後交易時段)。涵蓋 2026-11-20～2026-12-10（2 天），15 筆。[開啟](https://openapi.taifex.com.tw/v1/SSFRefferedOpeningPriceAh)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 日期 | `Date` | 20261120 |
| 股票代號 | `StockCode` | 00679B |
| 商品名稱 | `ContractName` | 元大美債20年ETF期貨 |
| 商品代號 | `TickerSymbol` | RZF |
| 月份 | `DeliveryMonth` | 202612 |
| 開盤參考價 | `ReferredOpeningPrice` | 26.09 |

### SSFRefferedOpeningPrice

股票期貨/選擇權調整開盤參考價。涵蓋 2026-11-27～2026-12-23（7 天），92 筆。[開啟](https://openapi.taifex.com.tw/v1/SSFRefferedOpeningPrice)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 日期 | `Date` | 20261127 |
| 股票代號 | `StockCode` | 3706 |
| 商品名稱 | `ContractName` | 神達期貨 |
| 商品契約代號 | `TickerSymbol` | PS1 |
| 月份 | `DeliveryMonth` | 202612 |
| 開盤參考價 | `ReferredOpeningPrice` | 60.3 |

### ContractAdj

股票期貨/選擇權契約調整一覽事項。涵蓋 2026-10-07～2027-01-05（21 天），45 筆。[開啟](https://openapi.taifex.com.tw/v1/ContractAdj)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 商品代號 | `Contact` | SU |
| 股票名稱 | `StockName` | 元大台灣價值高息ETF |
| 股票代號 | `StockId` | 00940 |
| 現金股利(減資退還現金)元/股 | `CashDividend(CapitalRepayment)NTD/share` | 0.055 |
| 股票股利股/股 | `StockDividend` | 0 |
| 契約調整類別 | `CorporateAction` | 除息 |
| 契約調整日期 | `AdjustmentDate` | 20261007 |

### TotalMarketPositionLimitForSingleStockFuturesAndEquityOptions

個股類全市場部位限制。涵蓋 2026-12-24（1 天），349 筆。[開啟](https://openapi.taifex.com.tw/v1/TotalMarketPositionLimitForSingleStockFuturesAndEquityOptions)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 資料日期 | `Date` | 20261224 |
| 標的證券類別 | `TypeOfTheUnderlyingSecurity` | 上市ETF期貨 |
| 代號 | `CodeOfUnderlyingStock` | OA |
| 名稱 | `NameOfUnderlyingStock` | 富邦上証 |
| 股票期貨與股票選擇權未沖銷部位表彰股數或單位數(A) | `TotalOpenInterestOfSingleStockFuturesAndEquityOptions` | 6770000 |
| 標的證券在外流通股數或已發行(募集 | `NumberOfSharesOutstandingOfUnderlyingStockOrNumberOfUnitsOutstandingOfETF` | 93439000 |
| 銷售)單位數)(B) | `Ratio` | 7.76 |

### SingleStockFuturesContractReferredOpeningPrice

股票期貨契約調整開盤參考價。涵蓋 2026-11-27～2026-12-23（7 天），92 筆。[開啟](https://openapi.taifex.com.tw/v1/SingleStockFuturesContractReferredOpeningPrice)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 開盤參考價日期 | `Date` | 20261127 |
| 股票代號 | `StockCode` | 3706 |
| 商品名稱 | `ContractName` | 神達期貨 |
| 商品代號 | `Contract` | PS1 |
| 月份 | `DeliveryMonth` | 202612 |
| 開盤參考價 | `ReferredOpeningPrice` | 60.3 |

### PositionLimitNonEquity

交易人部位限制-非個股類。沒有日期欄，31 筆。[開啟](https://openapi.taifex.com.tw/v1/PositionLimitNonEquity)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 商品代號 | `Contract` | BRF |
| 商品名稱 | `ContractName` | 布蘭特原油期貨 |
| 自然人部位限制(數量) | `Individual` | 1000 |
| 法人部位限制(數量) | `Institution` | 3000 |
| 期貨商部位限制(數量) | `ProprietaryTrader/MarketMaker` | 9000 |

### PositionLimitEquity

交易人部位限制-個股類。沒有日期欄，327 筆。[開啟](https://openapi.taifex.com.tw/v1/PositionLimitEquity)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 商品代號 | `Contract` | CA |
| 級數 | `Tier` | 1 |
| 證券標的名稱 | `StockName` | 南亞 |
| 證券代號 | `StockCode` | 1303 |
| 是否為股票期貨標的 | `StockFuturesFlag` | Y |
| 是否為股票選擇權標的 | `StockOptionsFlag` | Y |
| 自然人部位限制(數量) | `Individual` | 8000 |
| 法人/期貨自營商部位限制(數量) | `Institution/Proprietary` | 24000 |
| 造市者部位限制(數量) | `MarketMaker` | 60000 |

### SSFLists

股票期貨交易標的。沒有日期欄，327 筆。[開啟](https://openapi.taifex.com.tw/v1/SSFLists)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 股票期貨商品代碼 | `Contract` | CAF |
| 標的證券 | `UnderlyingStock` | 南亞塑膠工業股份有限公司 |
| 證券代號 | `StockCode` | 1303 |
| 標的證券簡稱 | `StockName` | 南亞 |
| 標的證券種類 | `Type` | 上市普通股標的證券 |

### SSOLists

股票選擇權交易標的。沒有日期欄，32 筆。[開啟](https://openapi.taifex.com.tw/v1/SSOLists)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 股票期貨商品契約代碼 | `Contract` | CAO |
| 標的證券 | `UnderlyingStock` | 南亞塑膠工業股份有限公司 |
| 證券代號 | `StockCode` | 1303 |
| 標的證券簡稱 | `StockName` | 南亞 |
| 標的證券種類 | `Type` | 上市普通股標的證券 |

### AnnualTradingVolume

各商品年成交量統計表。涵蓋 1998～2025（28 年），585 筆。[開啟](https://openapi.taifex.com.tw/v1/AnnualTradingVolume)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 年度 | `YYYY` | 1998 |
| 商品代號(契約) | `Contract` | TX |
| 商品名稱 | `ContractName` | 臺股期貨 |
| 年度成交數量 | `Volume` | 277908 |
| 年度交易日數量 | `NumberOfTradingDays` | 125 |
| 日平均成交數量 | `AvgDailyTradingVolume` | 2223 |
| 商品類別 | `ProductCategory` | 指數期貨 |

### MarketParticipants

市場參與者統計。涵蓋 2025-01～2026-11（23 個月），23 筆。[開啟](https://openapi.taifex.com.tw/v1/MarketParticipants)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 資料年月 | `YYYYMM` | 202611 |
| 自營商專營家數量 | `ProprietaryTradersFCMsWithExclusiveFuturesTradingBusinessNoOfParticipatingFirms` | 11 |
| 自營商他業兼營家數量 | `ProprietaryTradersSecuritiesFirmsWithConcurrentOperationsInFuturesBrokerageBusinessNoOfParticipatingFirms` | 18 |
| 經紀商專營總公司家數量 | `BrokersFuturesBrokersHeadOfficeNoOfParticipatingFirms` | 13 |
| 經紀商專營分總公司家數量 | `BrokersFuturesBrokersBranchOfficeNoOfParticipatingFirms` | 14 |
| 經紀商他業兼營總公司家數量 | `BrokersSecuritiesFirmsWithConcurrentOperationsInFuturesBrokerageBusinessHeadOfficeNoOfParticipatingFirms` | 11 |
| 經紀商他業兼營分總公司家數量 | `BrokersSecuritiesFirmsWithConcurrentOperationsInFuturesBrokerageBusinessBranchOfficeNoOfParticipatingFirms` | 76 |
| 交易輔助人總公司家數量 | `IntroducingBrokersHeadOfficeNoOfParticipatingFirms` | 39 |
| 交易輔助人分公司家數量 | `IntroducingBrokersBranchOfficeNoOfParticipatingFirms` | 671 |
| 一般結算會員家數量 | `ClearingMembersGeneralClearingMembersNoOfParticipatingFirms` | 17 |
| 個別結算會員家數量 | `ClearingMembersIndividualClearingMembersNoOfParticipatingFirms` | 10 |
| 結算銀行家數量 | `SettlementBanks` | 8 |
| 自然人交易人開戶數量 | `TotalNoOfTradingAccountsIndividualsAccounts` | 2140918 |
| 法人交易人開戶數量 | `TotalNoOfTradingAccountsInstitutionalInvestorsAccounts` | 12132 |
| 自然人交易戶數量 | `NumberOfActiveNoteAccountsIndividualsAccounts` | 184343 |
| 法人交易戶數量 | `NumberOfActiveNoteAccountsInstitutionalInvestorsAccounts` | 788 |

### MonthlyTradingStatisticsFutures

期貨各類交易人各商品交易量統計表。涵蓋 2026-11（1 個月），4 筆。[開啟](https://openapi.taifex.com.tw/v1/MonthlyTradingStatisticsFutures)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 資料年月 | `YYYYMM` | 202611 |
| 商品名稱 | `ContactName` | 股價指數期貨 |
| 交易量合計(單邊) | `TotalVolume` | 28675352 |
| 期貨經紀-自然人(買)數量 | `Brokers-Individual(Buy)` | 13508916 |
| 期貨經紀-自然人(賣)數量 | `Brokers-Individual(Sell)` | 13558151 |
| 期貨經紀-法人-證券自營(買)數量 | `Brokers-InstutionalInvestors-SecuritiesDealers(Buy)` | 47580 |
| 期貨經紀-法人-證券自營(賣)數量 | `Brokers-InstutionalInvestors-SecuritiesDealers(Sell)` | 48164 |
| 期貨經紀-法人-證券投信(買)數量 | `Brokers-InstutionalInvestors-SecuritiesInvestmentTrust(Buy)` | 139500 |
| 期貨經紀-法人-證券投信(賣)數量 | `Brokers-InstutionalInvestors-SecuritiesInvestmentTrust(Sell)` | 122585 |
| 期貨經紀-法人-外資及陸資(買)數量 | `Brokers-InstutionalInvestors-Foreign&MainlandAreaInstitutionalInvestors(Buy)` | 13654322 |
| 期貨經紀-法人-外資及陸資(賣)數量 | `Brokers-InstutionalInvestors-Foreign&MainlandAreaInstitutionalInvestors(Sell)` | 13635345 |
| 期貨經紀-法人-期貨經理及信託基金(買)數量 | `Brokers-InstutionalInvestors-ManagedFuturesEnterprisesAndFuturesTrustFunds(Buy)` | 3447 |
| 期貨經紀-法人-期貨經理及信託基金(賣)數量 | `Brokers-InstutionalInvestors-ManagedFuturesEnterprisesAndFuturesTrustFunds(Sell)` | 3792 |
| 期貨經紀-法人-其他機構投資人(買)數量 | `Brokers-InstutionalInvestors-OtherInstitutionalInvesters(Buy)` | 57117 |
| 期貨經紀-法人-其他機構投資人(賣)數量 | `Brokers-InstutionalInvestors-OtherInstitutionalInvesters(Sell)` | 55852 |
| 期貨自營商(買)數量 | `ProprietaryTraders(Buy)` | 1264470 |
| 期貨自營商(賣)數量 | `ProprietaryTraders(Sell)` | 1251463 |
| 期末未沖銷契約量 | `MonthEndOpenInterest` | 249312 |

### MonthlyTradingStatisticsOptions

選擇權各類交易人各商品交易量統計表。涵蓋 2026-11（1 個月），3 筆。[開啟](https://openapi.taifex.com.tw/v1/MonthlyTradingStatisticsOptions)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 資料年月 | `YYYYMM` | 202611 |
| 商品名稱 | `ContactName` | 股價指數選擇權 |
| 交易量合計(單邊) | `TotalVolume` | 11896075 |
| 期貨經紀-自然人(買)數量 | `Brokers-Individual(Buy)` | 5613258 |
| 期貨經紀-自然人(賣)數量 | `Brokers-Individual(Sell)` | 5279485 |
| 期貨經紀-法人-證券自營(買)數量 | `Brokers-InstutionalInvestors-SecuritiesDealers(Buy)` | 9451 |
| 期貨經紀-法人-證券自營(賣)數量 | `Brokers-InstutionalInvestors-SecuritiesDealers(Sell)` | 6375 |
| 期貨經紀-法人-證券投信(買)數量 | `Brokers-InstutionalInvestors-SecuritiesInvestmentTrust(Buy)` | 26513 |
| 期貨經紀-法人-證券投信(賣)數量 | `Brokers-InstutionalInvestors-SecuritiesInvestmentTrust(Sell)` | 169567 |
| 期貨經紀-法人-外資及陸資(買)數量 | `Brokers-InstutionalInvestors-Foreign&MainlandAreaInstitutionalInvestors(Buy)` | 3457574 |
| 期貨經紀-法人-外資及陸資(賣)數量 | `Brokers-InstutionalInvestors-Foreign&MainlandAreaInstitutionalInvestors(Sell)` | 3429481 |
| 期貨經紀-法人-期貨經理及信託基金(買)數量 | `Brokers-InstutionalInvestors-ManagedFuturesEnterprisesAndFuturesTrustFunds(Buy)` | 1030 |
| 期貨經紀-法人-期貨經理及信託基金(賣)數量 | `Brokers-InstutionalInvestors-ManagedFuturesEnterprisesAndFuturesTrustFunds(Sell)` | 1276 |
| 期貨經紀-法人-其他機構投資人(買)數量 | `Brokers-InstutionalInvestors-OtherInstitutionalInvesters(Buy)` | 17780 |
| 期貨經紀-法人-其他機構投資人(賣)數量 | `Brokers-InstutionalInvestors-OtherInstitutionalInvesters(Sell)` | 13947 |
| 期貨自營商(買)數量 | `ProprietaryTraders(Buy)` | 2770469 |
| 期貨自營商(賣)數量 | `ProprietaryTraders(Sell)` | 2995944 |
| 期末未沖銷契約量 | `MonthEndOpenInterest` | 181564 |

### AnnualTradingIndexFutures

商品年成交量統計-股價指數類（指數期貨）。涵蓋 1998～2025（28 年），263 筆。[開啟](https://openapi.taifex.com.tw/v1/AnnualTradingIndexFutures)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 年度 | `YYYY` | 1998 |
| 商品代號 | `Contract` | TX |
| 商品名稱 | `ContractName` | 臺股期貨 |
| 年度成交量 | `TotalVolume` | 277908 |
| 年度交易日數 | `NumberOfTradingDays` | 125 |
| 日平均成交量 | `AvgDailyTradingVolume` | 2223 |

### AnnualTradingIndexOptions

商品年成交量統計-股價指數類（指數選擇權）。涵蓋 2001～2025（25 年），99 筆。[開啟](https://openapi.taifex.com.tw/v1/AnnualTradingIndexOptions)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 年度 | `YYYY` | 2001 |
| 商品代號 | `Contract` | TXO |
| 商品名稱 | `ContractName` | 臺指選擇權 |
| 年度成交量 | `TotalVolume` | 5137 |
| 年度交易日數 | `NumberOfTradingDays` | 6 |
| 日平均成交量 | `AvgDailyTradingVolume` | 856 |

### AnnualTradingSSF

商品年成交量統計-股票類（股票期貨）。涵蓋 2010～2025（16 年），28 筆。[開啟](https://openapi.taifex.com.tw/v1/AnnualTradingSSF)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 年度 | `YYYY` | 2010 |
| 商品代號 | `Contract` | STF |
| 商品名稱 | `ContractName` | 股票期貨 |
| 年度成交量 | `TotalVolume` | 724375 |
| 年度交易日數 | `NumberOfTradingDays` | 236 |
| 日平均成交量 | `AvgDailyTradingVolume` | 3069 |

### AnnualTradingSSO

商品年成交量統計-股票類（股票選擇權）。涵蓋 2003～2025（23 年），34 筆。[開啟](https://openapi.taifex.com.tw/v1/AnnualTradingSSO)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 年度 | `YYYY` | 2003 |
| 商品代號 | `Contract` | STO |
| 商品名稱 | `ContractName` | 股票選擇權 |
| 年度成交量 | `TotalVolume` | 201733 |
| 年度交易日數 | `NumberOfTradingDays` | 237 |
| 日平均成交量 | `AvgDailyTradingVolume` | 851 |

### AnnualTradingIR

商品年成交量統計-利率類。涵蓋 2004～2019（16 年），26 筆。[開啟](https://openapi.taifex.com.tw/v1/AnnualTradingIR)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 年度 | `YYYY` | 2004 |
| 商品代號 | `Contract` | CPF |
| 商品名稱 | `ContractName` | 三十天期利率期貨 |
| 年度成交量 | `TotalVolume` | 209561 |
| 年度交易日數 | `NumberOfTradingDays` | 150 |
| 日平均成交量 | `AvgDailyTradingVolume` | 1397 |

### AnnualTradingGold

商品年成交量統計-商品類。涵蓋 2006～2025（20 年），63 筆。[開啟](https://openapi.taifex.com.tw/v1/AnnualTradingGold)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 年度 | `YYYY` | 2006 |
| 商品代號 | `Contract` | GDF |
| 商品名稱 | `ContractName` | 黃金期貨 |
| 年度成交量 | `TotalVolume` | 35027 |
| 年度交易日數 | `NumberOfTradingDays` | 195 |
| 日平均成交量 | `AvgDailyTradingVolume` | 180 |

### eTradeQty

每月市場電子式交易下單統計（網路與DMA下單）。涵蓋 2026-01～2026-10（10 個月），10 筆。[開啟](https://openapi.taifex.com.tw/v1/eTradeQty)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 資料年月 | `YYYYMM` | 202601 |
| 市場電子式交易成交量統計 | `Volume` | 69067041 |

### AnnualTradingFX

商品年成交量統計-匯率類。涵蓋 2015～2025（11 年），72 筆。[開啟](https://openapi.taifex.com.tw/v1/AnnualTradingFX)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 年度 | `YYYY` | 2015 |
| 商品代號 | `Contract` | RHF |
| 商品名稱 | `ContractName` | 美元兌人民幣期貨 |
| 年度成交量 | `TotalVolume` | 106938 |
| 年度交易日數 | `NumberOfTradingDays` | 116 |
| 日平均成交量 | `AvgDailyTradingVolume` | 922 |

### va04

股價指數類期貨商品每月平均成交金額。涵蓋 2018-08～2026-11（100 個月），100 筆。[開啟](https://openapi.taifex.com.tw/v1/va04)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 資料年月 | `YYYYMM` | 202611 |
| 股價指數類期貨商品每月平均成交金額 | `AverageDailyTradingValueForTheMonth` | 2510223300521 |

### va05

個股期貨商品每月平均成交金額(區分股票與ETF)。涵蓋 2010-01～2026-11（203 個月），349 筆。[開啟](https://openapi.taifex.com.tw/v1/va05)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 資料年月 | `YYYYMM` | 202611 |
| STF/ETF | `ContractType` | STF |
| 個股期貨商品每月平均成交金額 | `AverageDailyTradingValueForTheMonth` | 355792788993 |

### va06

利率期貨商品每月平均成交金額。涵蓋 2004-01～2013-04（88 個月），88 筆。[開啟](https://openapi.taifex.com.tw/v1/va06)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 資料年月 | `YYYYMM` | 201304 |
| 利率期貨商品每月平均成交金額 | `AverageDailyTradingValueForTheMonth` | 1224246 |

### va07

股價指數類選擇權商品每月平均成交金額(權利金)。涵蓋 2003-01～2026-11（287 個月），287 筆。[開啟](https://openapi.taifex.com.tw/v1/va07)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 資料年月 | `YYYYMM` | 202611 |
| 股價指數類選擇權商品每月平均成交金額(權利金) | `AverageDailyTradingValueForTheMonth` | 6565804189 |

### va08

個股選擇權商品每月平均成交金額(權利金-區分股票與ETF)。涵蓋 2009-01～2026-11（215 個月），347 筆。[開啟](https://openapi.taifex.com.tw/v1/va08)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 資料年月 | `YYYYMM` | 202611 |
| 股票/ETF | `ContractType` | ETC |
| 個股選擇權商品每月平均成交金額(權利金) | `AverageDailyTradingValueForTheMonth` | 3416019 |

### va09

商品類期貨每月平均成交金額。涵蓋 2004-05～2026-11（269 個月），269 筆。[開啟](https://openapi.taifex.com.tw/v1/va09)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 資料年月 | `YYYYMM` | 202611 |
| 商品類期貨每月平均成交金額 | `AverageDailyTradingValueForTheMonth` | 111858352 |

### va10

商品類選擇權每月平均成交金額(權利金)。涵蓋 2009-01～2026-11（215 個月），215 筆。[開啟](https://openapi.taifex.com.tw/v1/va10)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 資料年月 | `YYYYMM` | 202611 |
| 商品類選擇權每月平均成交金額(權利金) | `AverageDailyTradingValueForTheMonth` | 302557 |

### va11

匯率類期貨每月平均成交金額。涵蓋 2015-07～2026-11（137 個月），137 筆。[開啟](https://openapi.taifex.com.tw/v1/va11)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 資料年月 | `YYYYMM` | 202611 |
| 匯率類期貨每月平均成交金額 | `AverageDailyTradingValueForTheMonth` | 246874033 |

### va12

每日個股期貨交易量統計表（區分股票與ETF）。涵蓋 2026-12-24（1 天），2 筆。[開啟](https://openapi.taifex.com.tw/v1/va12)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 日期 | `Date` | 20261224 |
| 股票期貨/ETF期貨契約代號 | `ContractType` | STF |
| 交易量 | `Volume` | 438213 |

### va13

每月個股期貨交易量統計表（區分股票與ETF）。涵蓋 2026-11（1 個月），2 筆。[開啟](https://openapi.taifex.com.tw/v1/va13)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 資料年月 | `YYYYMM` | 202611 |
| 股票期貨/ETF期貨契約代號 | `ContractType` | STF |
| 交易量 | `Volume` | 14862862 |

### va14

每年個股期貨交易量統計表（區分股票與ETF）。涵蓋 2025（1 年），2 筆。[開啟](https://openapi.taifex.com.tw/v1/va14)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 資料年度 | `YYYY` | 2025 |
| 股票期貨/ETF期貨契約代號 | `ContractType` | STF |
| 交易量 | `Volume` | 72276818 |

### Daily_FUT

期貨商交易量日報表－期貨。涵蓋 2026-12-01～2026-12-24（18 天），30,294 筆。[開啟](https://openapi.taifex.com.tw/v1/Daily_FUT)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 期貨商代號 | `FCMCode` | F004000 |
| 期貨商名稱 | `FCMName` | 凱基期貨 |
| 日期 | `Date` | 20261201 |
| 商品 | `Contract` | MXF |
| 交易量 | `Volume` | 219311 |

### Weekly_FUT

期貨商交易量週報表－期貨。涵蓋 2026-11-30～2026-12-21 起的 4 週，6,732 筆。[開啟](https://openapi.taifex.com.tw/v1/Weekly_FUT)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 期貨商代號 | `FCMCode` | F004000 |
| 期貨商名稱 | `FCMName` | 凱基期貨 |
| 開始日期 | `FromDate` | 20261130 |
| 結束日期 | `ToDate` | 20261204 |
| 商品 | `Contract` | MXF |
| 交易量 | `Volume` | 1178560 |

### Monthly_FUT

期貨商交易量月報表－期貨。涵蓋 2026-01～2026-11（11 個月），19,602 筆。[開啟](https://openapi.taifex.com.tw/v1/Monthly_FUT)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 期貨商代號 | `FCMCode` | F004000 |
| 期貨商名稱 | `FCMName` | 凱基期貨 |
| 日期 | `YYYYMM` | 202601 |
| 商品 | `Contract` | MXF |
| 交易量 | `Volume` | 2892789 |

### Yearly_FUT

期貨商交易量年報表－期貨。涵蓋 2016～2025（10 年），25,920 筆。[開啟](https://openapi.taifex.com.tw/v1/Yearly_FUT)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 期貨商代號 | `FCMCode` | F021000 |
| 期貨商名稱 | `FCMName` | 元大期貨 |
| 日期 | `YYYY` | 2016 |
| 商品 | `Contract` | GBF |
| 交易量 | `Volume` | 0 |

### Daily_OPT

期貨商交易量日報表－選擇權。涵蓋 2026-12-01～2026-12-24（18 天），4,860 筆。[開啟](https://openapi.taifex.com.tw/v1/Daily_OPT)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 期貨商代號 | `FCMCode` | F021000 |
| 期貨商名稱 | `FCMName` | 元大期貨 |
| 日期 | `Date` | 20261201 |
| 商品 | `Contract` | TEO |
| 交易量 | `Volume` | 0 |

### Weekly_OPT

期貨商交易量週報表－選擇權。涵蓋 2026-11-30～2026-12-21 起的 4 週，1,080 筆。[開啟](https://openapi.taifex.com.tw/v1/Weekly_OPT)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 期貨商代號 | `FCMCode` | F021000 |
| 期貨商名稱 | `FCMName` | 元大期貨 |
| 開始日期 | `FromDate` | 20261130 |
| 結束日期 | `ToDate` | 20261204 |
| 商品 | `Contract` | TEO |
| 交易量 | `Volume` | 0 |

### Monthly_OPT

期貨商交易量月報表－選擇權。涵蓋 2026-01～2026-11（11 個月），3,300 筆。[開啟](https://openapi.taifex.com.tw/v1/Monthly_OPT)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 期貨商代號 | `FCMCode` | F034999 |
| 期貨商名稱 | `FCMName` | 澳帝華期貨自營 |
| 日期 | `YYYYMM` | 202601 |
| 商品 | `Contract` | TEO |
| 交易量 | `Volume` | 9624 |

### Yearly_OPT

期貨商交易量年報表－選擇權。涵蓋 2016～2025（10 年），7,200 筆。[開啟](https://openapi.taifex.com.tw/v1/Yearly_OPT)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 期貨商代號 | `FCMCode` | F034999 |
| 期貨商名稱 | `FCMName` | 澳帝華期貨自營 |
| 日期 | `YYYY` | 2016 |
| 商品 | `Contract` | TEO |
| 交易量 | `Volume` | 37950 |

### Daily_OPT_W

期貨商交易量週到期選擇權日報表。涵蓋 2026-12-24（1 天），33 筆。[開啟](https://openapi.taifex.com.tw/v1/Daily_OPT_W)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 期貨商代號 | `FCMCode` | S509999 |
| 期貨商名稱 | `FCMName` | 華南永昌證券自營 |
| 日期 | `Date` | 20261224 |
| 短天期選擇權交易口數 | `Volume` | 166 |
| 市占率 | `Ratio` | 0.04 |

### NetValuePerShareStatement

期貨商每股淨值明細表。涵蓋 2026-11（1 個月），39 筆。[開啟](https://openapi.taifex.com.tw/v1/NetValuePerShareStatement)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 年月 | `YYYYMM` | 202611 |
| 期貨商代號 | `FCMCode` | S509 |
| 淨值(元) | `NetValue` | 381887088 |
| 股數(仟股) | `Shares` | 60000 |
| 每股淨值 | `NetValuePerShare` | 6.36 |

### AccumulatedIncomeStatementBeforeTaxStatement

期貨商稅前累計損益明細表。涵蓋 2026-11（1 個月），39 筆。[開啟](https://openapi.taifex.com.tw/v1/AccumulatedIncomeStatementBeforeTaxStatement)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 年月 | `YYYYMM` | 202611 |
| 期貨商代號 | `FCMCode` | F021 |
| 本期收入 | `Revenue` | 4406755071 |
| 本期支出 | `Expense` | 5183297288 |
| 本期損益 | `NetIncome` | -776542217 |

### NetValuePerShareS

兼營期貨商每股淨值明細表。涵蓋 2026-11（1 個月），24 筆。[開啟](https://openapi.taifex.com.tw/v1/NetValuePerShareS)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 資料年月 | `YYYYMM` | 202611 |
| 期貨商代號 | `FCMCode` | S509 |
| 期貨商名稱 | `FCMName` | 華南永昌證券 |
| 淨值(元) | `NetValue(NTD)` | 381887088 |
| 股數(仟) | `Shares(InThousand)` | 60000 |
| 每股淨值 | `NetValuePerShare` | 6.36 |

### NetValuePerShareF

專營期貨商每股淨值明細表。涵蓋 2026-11（1 個月），14 筆。[開啟](https://openapi.taifex.com.tw/v1/NetValuePerShareF)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 資料年月 | `YYYYMM` | 202611 |
| 期貨商代號 | `FCMCode` | F040 |
| 期貨商名稱 | `FCMName` | 台新期貨 |
| 淨值(元) | `NetValue(NTD)` | 3295233638 |
| 股數(仟) | `Shares(InThousand)` | 295662 |
| 每股淨值 | `NetValuePerShare` | 11.15 |

### NetValuePerShareR

複委託期貨商每股淨值明細表。涵蓋 2026-11（1 個月），1 筆。[開啟](https://openapi.taifex.com.tw/v1/NetValuePerShareR)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 資料年月 | `YYYYMM` | 202611 |
| 期貨商代號 | `FCMCode` | R201 |
| 期貨商名稱 | `FCMName` | 美商愛德盟期貨經紀股份有限公司台灣分公司 |
| 淨值(元) | `NetValue(NTD)` | 184576709 |
| 股數(仟) | `Shares(InThousand)` | 5000 |
| 每股淨值 | `NetValuePerShare` | 36.92 |

### AccumulatedIncomeStateS

兼營期貨商稅前累計損益明細表。涵蓋 2026-11（1 個月），24 筆。[開啟](https://openapi.taifex.com.tw/v1/AccumulatedIncomeStateS)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 資料年月 | `YYYYMM` | 202611 |
| 期貨商代號 | `FCMCode` | S980 |
| 期貨商名稱 | `FCMName` | 元大證券股份有限公司 |
| 本期收入 | `Revenue` | -191895042 |
| 本期支出 | `Expense` | 278300305 |
| 本期損益 | `NetIncome` | -470195347 |

### AccumulatedIncomeStateF

專營期貨商稅前累計損益明細表。涵蓋 2026-11（1 個月），14 筆。[開啟](https://openapi.taifex.com.tw/v1/AccumulatedIncomeStateF)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 資料年月 | `YYYYMM` | 202611 |
| 期貨商代號 | `FCMCode` | F021 |
| 期貨商名稱 | `FCMName` | 元大期貨 |
| 本期收入 | `Revenue` | 4406755071 |
| 本期支出 | `Expense` | 5183297288 |
| 本期損益 | `NetIncome` | -776542217 |

### AccumulatedIncomeStateR

複委託期貨商稅前累計損益明細表。涵蓋 2026-11（1 個月），1 筆。[開啟](https://openapi.taifex.com.tw/v1/AccumulatedIncomeStateR)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 資料年月 | `YYYYMM` | 202611 |
| 期貨商代號 | `FCMCode` | R201 |
| 期貨商名稱 | `FCMName` | 美商愛德盟期貨經紀股份有限公司台灣分公司 |
| 本期收入 | `Revenue` | 95419791 |
| 本期支出 | `Expense` | 119896463 |
| 本期損益 | `NetIncome` | -24476672 |

### NetIncomeRankingS

兼營期貨商稅前損益排序表。涵蓋 2026-11（1 個月），24 筆。[開啟](https://openapi.taifex.com.tw/v1/NetIncomeRankingS)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 資料年月 | `YYYYMM` | 202611 |
| 期貨商代號 | `FCMCode` | S980 |
| 期貨商名稱 | `FCMName` | 元大證券股份有限公司 |
| 本月損益 | `NetIncomeThisMonth` | -88245402 |

### NetIncomeRankingF

專營期貨商稅前損益排序表。涵蓋 2026-11（1 個月），14 筆。[開啟](https://openapi.taifex.com.tw/v1/NetIncomeRankingF)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 資料年月 | `YYYYMM` | 202611 |
| 期貨商代號 | `FCMCode` | F029 |
| 期貨商名稱 | `FCMName` | 康和期貨 |
| 本月損益 | `NetIncomeThisMonth` | -18961364 |

### NetIncomeRankingR

複委託期貨商稅前損益排序表。涵蓋 2026-11（1 個月），1 筆。[開啟](https://openapi.taifex.com.tw/v1/NetIncomeRankingR)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 資料年月 | `YYYYMM` | 202611 |
| 期貨商代號 | `FCMCode` | R201 |
| 期貨商名稱 | `FCMName` | 美商愛德盟期貨經紀股份有限公司台灣分公司 |
| 本月損益 | `NetIncomeThisMonth` | 3282613 |

### IncomeStatementS

兼營期貨商稅前累計損益彙總表。涵蓋 2026-11（1 個月），24 筆。[開啟](https://openapi.taifex.com.tw/v1/IncomeStatementS)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 資料年月 | `YYYYMM` | 202611 |
| 期貨商代號 | `FCMCode` | S102 |
| 期貨商名稱 | `FCMName` | 合庫證券 |
| 本月稅前損益 | `NetIncomeBeforeTaxThisMonth` | 5316388 |
| 截至上月累計損益 | `AccumulatedNetIncomeLastMonth` | 11819247 |
| 截至本月累計損益 | `AccumulatedNetIncome` | 17135635 |

### IncomeStatementF

專營期貨商稅前累計損益彙總表。涵蓋 2026-11（1 個月），14 筆。[開啟](https://openapi.taifex.com.tw/v1/IncomeStatementF)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 資料年月 | `YYYYMM` | 202611 |
| 期貨商代號 | `FCMCode` | F001 |
| 期貨商名稱 | `FCMName` | 國泰期貨 |
| 本月稅前損益 | `NetIncomeBeforeTaxThisMonth` | 40052754 |
| 截至上月累計損益 | `AccumulatedNetIncomeLastMonth` | 362107726 |
| 截至本月累計損益 | `AccumulatedNetIncome` | 402160480 |

### IncomeStatementR

複委託期貨商稅前累計損益彙總表。涵蓋 2026-11（1 個月），1 筆。[開啟](https://openapi.taifex.com.tw/v1/IncomeStatementR)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 資料年月 | `YYYYMM` | 202611 |
| 期貨商代號 | `FCMCode` | R201 |
| 期貨商名稱 | `FCMName` | 美商愛德盟期貨經紀股份有限公司台灣分公司 |
| 本月稅前損益 | `NetIncomeBeforeTaxThisMonth` | 3282613 |
| 截至上月累計損益 | `AccumulatedNetIncomeLastMonth` | 23896028 |
| 截至本月累計損益 | `AccumulatedNetIncome` | 27178641 |

### EPSBeforeTaxS

兼營期貨商每股稅前盈餘統計表。涵蓋 2026-11（1 個月），24 筆。[開啟](https://openapi.taifex.com.tw/v1/EPSBeforeTaxS)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 資料年月 | `YYYYMM` | 202611 |
| 期貨商代號 | `FCMCode` | S844 |
| 期貨商名稱 | `FCMName` | 摩根大通證券 |
| 當月稅前損益 | `NetIncomeBeforeTax` | 142851786 |
| 累計稅前損益 | `AccumulatedIncomeBeforeTax` | 1241268586 |
| 股數 | `Shares` | 333730000 |
| 當月每股稅前盈餘 | `EPS-NetIncomeBeforeTax` | 0.43 |
| 累計每股稅前盈餘 | `EPS-AccumulatedIncomeBeforeTax` | 3.72 |

### EPSBeforeTaxF

專營期貨商每股稅前盈餘統計表。涵蓋 2026-11（1 個月），14 筆。[開啟](https://openapi.taifex.com.tw/v1/EPSBeforeTaxF)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 資料年月 | `YYYYMM` | 202611 |
| 期貨商代號 | `FCMCode` | F034 |
| 期貨商名稱 | `FCMName` | 澳帝華期貨 |
| 當月稅前損益 | `NetIncomeBeforeTax` | 1485817497 |
| 累計稅前損益 | `AccumulatedIncomeBeforeTax` | 3838505622 |
| 股數 | `Shares` | 80000000 |
| 當月每股稅前盈餘 | `EPS-NetIncomeBeforeTax` | 18.57 |
| 累計每股稅前盈餘 | `EPS-AccumulatedIncomeBeforeTax` | 47.98 |

### EPSBeforeTaxR

複委託期貨商每股稅前盈餘統計表。涵蓋 2026-11（1 個月），1 筆。[開啟](https://openapi.taifex.com.tw/v1/EPSBeforeTaxR)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 資料年月 | `YYYYMM` | 202611 |
| 期貨商代號 | `FCMCode` | R201 |
| 期貨商名稱 | `FCMName` | 美商愛德盟期貨經紀股份有限公司台灣分公司 |
| 當月稅前損益 | `NetIncomeBeforeTax` | 3282613 |
| 累計稅前損益 | `AccumulatedIncomeBeforeTax` | 27178641 |
| 股數 | `Shares` | 5000000 |
| 當月每股稅前盈餘 | `EPS-NetIncomeBeforeTax` | 0.66 |
| 累計每股稅前盈餘 | `EPS-AccumulatedIncomeBeforeTax` | 5.44 |

### CCP_CMLists

店頭集中結算會員名冊。涵蓋 2026-12-24（1 天），33 筆。[開啟](https://openapi.taifex.com.tw/v1/CCP_CMLists)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 結算會員中文名稱 | `FCMName` | 台北富邦商業銀行股份有限公司 |
| 結算會員類別 | `Type` | 一般 |
| 日期 | `Date` | 20261224 |

### CustodianBankLists

保管銀行名冊。涵蓋 2026-12-24（1 天），30 筆。[開啟](https://openapi.taifex.com.tw/v1/CustodianBankLists)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 保銀名稱 | `Name` | 美商摩根大通銀行台北分行 |
| 保銀地址 | `Address` | 台北市信義區信義路五段108號8樓 |
| 保銀電話 | `TelNo` | (02)27259800 |
| 日期 | `Date` | 20261224 |

### CMLists

結算會員名冊。涵蓋 2026-12-24（1 天），27 筆。[開啟](https://openapi.taifex.com.tw/v1/CMLists)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 結算會員代號 | `FCMCode` | F001 |
| 結算會員名稱 | `FCMName` | 國泰期貨(股)公司 |
| 結算會員類別 | `Type` | 一般 |
| 日期 | `Date` | 20261224 |

### ClearingBankLists

結算銀行名冊。涵蓋 2026-12-24（1 天），8 筆。[開啟](https://openapi.taifex.com.tw/v1/ClearingBankLists)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 結算銀行名稱 | `ClearBankName` | 臺灣銀行(Bank of Taiwan) |
| 日期 | `Date` | 20261224 |

### FCMLists

期貨商總公司名冊。沒有日期欄，39 筆。[開啟](https://openapi.taifex.com.tw/v1/FCMLists)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 期貨商代號 | `FCMCode` | F001 |
| 期貨商名稱 | `FCMName` | 國泰期貨股份有限公司 |
| 地址 | `Address` | 台北市敦化南路二段333號19樓部分、335號10樓部分 |
| 電話 | `TelNo` | (02)23269899 |

### FCMBranchLists

期貨商分公司名冊。沒有日期欄，90 筆。[開啟](https://openapi.taifex.com.tw/v1/FCMBranchLists)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 期貨商代號 | `FCMCode` | F002002 |
| 期貨商名稱 | `FCMName` | 永豐期貨股份有限公司-台中分公司 |
| 地址 | `Address` | 台中市南屯區惠中路3段69號4樓 |
| 電話 | `TelNo` | (04)36018288 |

### MarketMakerListsFut

期貨商品造市者清單。沒有日期欄，54 筆。[開啟](https://openapi.taifex.com.tw/v1/MarketMakerListsFut)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 造市者期貨商代號 | `FCMCode` | B224999 |
| 造市者名稱 | `FCMName` | 中信銀 |
| 造市商品代號 | `Contract` | RHF |
| 造市商品名稱 | `ContractName` | 美元兌人民幣期貨 |

### MarketMakerListsOpt

選擇權商品造市者清單。沒有日期欄，19 筆。[開啟](https://openapi.taifex.com.tw/v1/MarketMakerListsOpt)

| 欄位 | JSON 欄名 | 範例 |
|---|---|---|
| 造市者期貨商代號 | `FCMCode` | F020999 |
| 造市者名稱 | `FCMName` | 群益期自營 |
| 造市商品代號 | `Contract` | STC |
| 造市商品名稱 | `ContractName` | 股票選擇權 |
