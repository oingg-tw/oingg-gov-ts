/**
 * 四支排程各自依序抓哪些資料集（使用者 2026-12-26 確認，56 支併成 4 支，沒有任何一份變慢；取代 2026-12-09「只合時間完全相同的」）。
 * 鍵是 Cloud Scheduler 的 job 名稱，值是 /api/ingest/<x> 的 x，照抓的順序。每個資料集剛好在一組裡，或在下面的 UNSCHEDULED（有測試）。
 */
export const INGEST_GROUPS: Record<string, string[]> = {
  // 每天 22:02。來源只留最近兩個交易日（淨值），漏一天就補不回來，所以單獨一支。
  'gov-fund-nav-daily': ['fund-daily-nav', 'fund-distribution'],
  // 週一到週六 03:05。每天會變的，和公布隔天就要有的。
  'gov-macro-daily': [
    'cbc-policy-rate',
    'us-policy-rate',
    'daily-usd-twd-rate',
    'monthly-cpi',
    'monthly-business-cycle-indicator',
    'quarterly-gdp',
    'quarterly-gdp-expenditure',
    'monthly-unemployment-rate',
    'financial-institution-posted-rate',
    'gov-bond-yield-10y',
    'monthly-money-market-rate',
    'five-major-bank-rate',
    'monthly-monetary-aggregate',
    'monthly-stock-market-summary',
    'daily-taibir-rate',
    'daily-us-treasury-yield-10y',
    'quarterly-us-gnp-deflator',
    'ecb-policy-rate', // 清晨不穩時一次可以拖到兩分鐘，排最後
  ],
  // 週二 03:30。來源只留最新一份或最近幾期，跟有完整歷史的分開，不被拖累。
  'gov-latest-only-weekly': [
    'fund-basic-info',
    'monthly-fund-expense',
    'monthly-youth-home-loan',
    'pension',
    'monthly-labor-fund-sector-weight',
    'quarterly-insurer-dispute',
  ],
  // 週四 03:30。來源給整段歷史，漏一週下週就補回來。
  'gov-history-weekly': [
    'monthly-new-loan',
    'monthly-export-order',
    'monthly-purchasing-managers-index',
    'monthly-exchange-rate',
    'monthly-credit-card-spending',
    'monthly-trade-value',
    'bimonthly-business-sales',
    'monthly-einvoice-sales',
    'monthly-wholesale-retail-food-sales',
    'daily-wti-crude-oil-price',
    'monthly-labor-pension-fund-return',
    'monthly-construction-cost-index',
    'monthly-five-major-bank-new-loan',
    'monthly-building-sale-registration',
    'monthly-building-permit',
    'monthly-ownership-registration',
    'monthly-building-start',
    'monthly-taipei-housing-price-index',
    'monthly-consumer-loan-balance',
    'monthly-township-population',
    'monthly-loan-balance',
    'annual-life-expectancy',
    'monthly-insurance-market',
    'monthly-tax-revenue',
    'annual-income-tax',
    'land-price',
    'annual-household-finance',
    'business-cycle-reference-date',
  ],
};

/** 讀 repo 裡固定檔案的，不排程（使用者 2026-12-26）：換檔部署後，用使用者帳號打一次 /api/ingest/<x>。 */
export const UNSCHEDULED = ['bank-prepayment-penalty', 'insurer-financial'];
