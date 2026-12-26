import { EXPORT_DATASET as bankPrepaymentPenalty } from '@/domains/bankPrepaymentPenalty/service';
import { EXPORT_DATASET as businessCycleReferenceDate } from '@/domains/businessCycleReferenceDate/service';
import { EXPORT_DATASET as cbcPolicyRate } from '@/domains/cbcPolicyRate/service';
import { EXPORT_DATASET as dailyFuturesInstitutionalPosition } from '@/domains/dailyFuturesInstitutionalPosition/service';
import { EXPORT_DATASET as dailyFuturesLargeTraderPosition } from '@/domains/dailyFuturesLargeTraderPosition/service';
import { EXPORT_DATASET as dailyTaiexOptionPutCallRatio } from '@/domains/dailyTaiexOptionPutCallRatio/service';
import { EXPORT_DATASET as dailyTaibirRate } from '@/domains/dailyTaibirRate/service';
import { EXPORT_DATASET as dailyUsdTwdRate } from '@/domains/dailyUsdTwdRate/service';
import { EXPORT_DATASET as dailyUsTreasuryYield10y } from '@/domains/dailyUsTreasuryYield10y/service';
import { EXPORT_DATASET as dailyWtiCrudeOilPrice } from '@/domains/dailyWtiCrudeOilPrice/service';
import { EXPORT_DATASET as ecbPolicyRate } from '@/domains/ecbPolicyRate/service';
import { EXPORT_DATASET as financialInstitutionPostedRate } from '@/domains/financialInstitutionPostedRate/service';
import { EXPORT_DATASET as fundBasicInfo } from '@/domains/fundBasicInfo/service';
import { EXPORT_DATASET as fundDailyNav } from '@/domains/fundDailyNav/service';
import { EXPORT_DATASET as fundDistribution } from '@/domains/fundDistribution/service';
import { EXPORT_DATASET as govBondYield10y } from '@/domains/govBondYield10y/service';
import { EXPORT_DATASET as monthlyBuildingPermit } from '@/domains/monthlyBuildingPermit/service';
import { EXPORT_DATASET as monthlyBuildingSaleRegistration } from '@/domains/monthlyBuildingSaleRegistration/service';
import { EXPORT_DATASET as monthlyBusinessCycleIndicator } from '@/domains/monthlyBusinessCycleIndicator/service';
import { EXPORT_DATASET as monthlyConstructionCostIndex } from '@/domains/monthlyConstructionCostIndex/service';
import { EXPORT_DATASET as monthlyCpi } from '@/domains/monthlyCpi/service';
import { EXPORT_DATASET as monthlyExchangeRate } from '@/domains/monthlyExchangeRate/service';
import { EXPORT_DATASET as monthlyExportOrder } from '@/domains/monthlyExportOrder/service';
import { EXPORT_DATASET as monthlyCreditCardSpending } from '@/domains/monthlyCreditCardSpending/service';
import { EXPORT_DATASET as monthlyFiveMajorBankNewLoan } from '@/domains/monthlyFiveMajorBankNewLoan/service';
import { EXPORT_DATASET as monthlyFiveMajorBankRate } from '@/domains/monthlyFiveMajorBankRate/service';
import { EXPORT_DATASET as monthlyLaborFundSectorWeight } from '@/domains/monthlyLaborFundSectorWeight/service';
import { EXPORT_DATASET as monthlyLaborPensionFundReturn } from '@/domains/monthlyLaborPensionFundReturn/service';
import { EXPORT_DATASET as monthlyMonetaryAggregate } from '@/domains/monthlyMonetaryAggregate/service';
import { EXPORT_DATASET as monthlyMoneyMarketRate } from '@/domains/monthlyMoneyMarketRate/service';
import { EXPORT_DATASET as monthlyNewLoan } from '@/domains/monthlyNewLoan/service';
import { EXPORT_DATASET as monthlyPurchasingManagersIndex } from '@/domains/monthlyPurchasingManagersIndex/service';
import { EXPORT_DATASET as monthlyStockMarketSummary } from '@/domains/monthlyStockMarketSummary/service';
import { EXPORT_DATASET as monthlyTradeValue } from '@/domains/monthlyTradeValue/service';
import { EXPORT_DATASET as medicalProductPermit } from '@/domains/medicalProductPermit/service';
import { EXPORT_DATASET as inventionPatent } from '@/domains/inventionPatent/service';
import { EXPORT_DATASET as inventionPatentTransfer } from '@/domains/inventionPatentTransfer/service';
import { EXPORT_DATASET as monthlySalary } from '@/domains/monthlySalary/service';
import { EXPORT_DATASET as annualOccupationSalary } from '@/domains/annualOccupationSalary/service';
import { EXPORT_DATASET as annualStartingSalary } from '@/domains/annualStartingSalary/service';
import { EXPORT_DATASET as homeContract } from '@/domains/homeContract/service';
import { EXPORT_DATASET as realEstateTransaction } from '@/domains/realEstateTransaction/service';
import { EXPORT_DATASET as quarterlyDepositLoanRate } from '@/domains/quarterlyDepositLoanRate/service';
import { EXPORT_DATASET as monthlyDomesticBankOverdueLoan } from '@/domains/monthlyDomesticBankOverdueLoan/service';
import { EXPORT_DATASET as monthlyBankAssetQuality } from '@/domains/monthlyBankAssetQuality/service';
import { EXPORT_DATASET as monthlyCreditCardIssuerStatistic } from '@/domains/monthlyCreditCardIssuerStatistic/service';
import { EXPORT_DATASET as creditCardIssuerTerm } from '@/domains/creditCardIssuerTerm/service';
import { EXPORT_DATASET as bimonthlyBusinessSales } from '@/domains/bimonthlyBusinessSales/service';
import { EXPORT_DATASET as monthlyEinvoiceSales } from '@/domains/monthlyEinvoiceSales/service';
import { EXPORT_DATASET as monthlyWholesaleRetailFoodSales } from '@/domains/monthlyWholesaleRetailFoodSales/service';
import { EXPORT_DATASET as annualHouseholdFinance } from '@/domains/annualHouseholdFinance/service';
import { EXPORT_DATASET as pension } from '@/domains/pension/service';
import { EXPORT_DATASET as annualLifeExpectancy } from '@/domains/annualLifeExpectancy/service';
import { EXPORT_DATASET as monthlyInsuranceMarket } from '@/domains/monthlyInsuranceMarket/service';
import { EXPORT_DATASET as monthlyTaxRevenue } from '@/domains/monthlyTaxRevenue/service';
import { EXPORT_DATASET as annualIncomeTax } from '@/domains/annualIncomeTax/service';
import { EXPORT_DATASET as landPrice } from '@/domains/landPrice/service';
import { EXPORT_DATASET as monthlyLoanBalance } from '@/domains/monthlyLoanBalance/service';
import { EXPORT_DATASET as monthlyFundExpense } from '@/domains/monthlyFundExpense/service';
import { EXPORT_DATASET as insurerFinancial } from '@/domains/insurerFinancial/service';
import { EXPORT_DATASET as monthlyOwnershipRegistration } from '@/domains/monthlyOwnershipRegistration/service';
import { EXPORT_DATASET as monthlyBuildingStart } from '@/domains/monthlyBuildingStart/service';
import { EXPORT_DATASET as monthlyTaipeiHousingPriceIndex } from '@/domains/monthlyTaipeiHousingPriceIndex/service';
import { EXPORT_DATASET as monthlyConsumerLoanBalance } from '@/domains/monthlyConsumerLoanBalance/service';
import { EXPORT_DATASET as monthlyYouthHomeLoan } from '@/domains/monthlyYouthHomeLoan/service';
import { EXPORT_DATASET as monthlyTownshipPopulation } from '@/domains/monthlyTownshipPopulation/service';
import { EXPORT_DATASET as monthlyUnemploymentRate } from '@/domains/monthlyUnemploymentRate/service';
import { EXPORT_DATASET as quarterlyGdp } from '@/domains/quarterlyGdp/service';
import { EXPORT_DATASET as quarterlyGdpExpenditure } from '@/domains/quarterlyGdpExpenditure/service';
import { EXPORT_DATASET as quarterlyInsurerDispute } from '@/domains/quarterlyInsurerDispute/service';
import { EXPORT_DATASET as quarterlyUsGnpDeflator } from '@/domains/quarterlyUsGnpDeflator/service';
import { EXPORT_DATASET as usPolicyRate } from '@/domains/usPolicyRate/service';

// /api/ingest/<job> → ingestion_runs.dataset（= export view 名），直接引用各服務的 EXPORT_DATASET，不手抄。
// 銅層寫入失敗的 log 用它標資料集，shared/bronzeRun.ts 用它驗證重跑的紀錄是這個 job 的，
// scripts/replayIngest.ts 用它從資料集找回端點。
export const DATASET_BY_JOB: Record<string, string> = {
  'bank-prepayment-penalty': bankPrepaymentPenalty,
  'business-cycle-reference-date': businessCycleReferenceDate,
  'cbc-policy-rate': cbcPolicyRate,
  'daily-futures-institutional-position': dailyFuturesInstitutionalPosition,
  'daily-futures-large-trader-position': dailyFuturesLargeTraderPosition,
  'daily-taibir-rate': dailyTaibirRate,
  'daily-taiex-option-put-call-ratio': dailyTaiexOptionPutCallRatio,
  'daily-usd-twd-rate': dailyUsdTwdRate,
  'daily-us-treasury-yield-10y': dailyUsTreasuryYield10y,
  'daily-wti-crude-oil-price': dailyWtiCrudeOilPrice,
  'ecb-policy-rate': ecbPolicyRate,
  'financial-institution-posted-rate': financialInstitutionPostedRate,
  'fund-basic-info': fundBasicInfo,
  'fund-daily-nav': fundDailyNav,
  'fund-distribution': fundDistribution,
  'gov-bond-yield-10y': govBondYield10y,
  'monthly-building-permit': monthlyBuildingPermit,
  'monthly-building-sale-registration': monthlyBuildingSaleRegistration,
  'monthly-business-cycle-indicator': monthlyBusinessCycleIndicator,
  'monthly-construction-cost-index': monthlyConstructionCostIndex,
  'monthly-cpi': monthlyCpi,
  'monthly-credit-card-spending': monthlyCreditCardSpending,
  'monthly-exchange-rate': monthlyExchangeRate,
  'monthly-export-order': monthlyExportOrder,
  'five-major-bank-rate': monthlyFiveMajorBankRate,
  'monthly-five-major-bank-new-loan': monthlyFiveMajorBankNewLoan,
  'monthly-labor-fund-sector-weight': monthlyLaborFundSectorWeight,
  'monthly-labor-pension-fund-return': monthlyLaborPensionFundReturn,
  'monthly-monetary-aggregate': monthlyMonetaryAggregate,
  'monthly-money-market-rate': monthlyMoneyMarketRate,
  'monthly-new-loan': monthlyNewLoan,
  'monthly-purchasing-managers-index': monthlyPurchasingManagersIndex,
  'monthly-stock-market-summary': monthlyStockMarketSummary,
  'monthly-trade-value': monthlyTradeValue,
  'medical-product-permit': medicalProductPermit,
  'invention-patent': inventionPatent,
  'invention-patent-transfer': inventionPatentTransfer,
  'monthly-salary': monthlySalary,
  'annual-occupation-salary': annualOccupationSalary,
  'annual-starting-salary': annualStartingSalary,
  'home-contract': homeContract,
  'real-estate-transaction': realEstateTransaction,
  'quarterly-deposit-loan-rate': quarterlyDepositLoanRate,
  'monthly-domestic-bank-overdue-loan': monthlyDomesticBankOverdueLoan,
  'monthly-bank-asset-quality': monthlyBankAssetQuality,
  'monthly-credit-card-issuer-statistic': monthlyCreditCardIssuerStatistic,
  'credit-card-issuer-term': creditCardIssuerTerm,
  'bimonthly-business-sales': bimonthlyBusinessSales,
  'monthly-einvoice-sales': monthlyEinvoiceSales,
  'monthly-wholesale-retail-food-sales': monthlyWholesaleRetailFoodSales,
  'annual-household-finance': annualHouseholdFinance,
  'pension': pension,
  'annual-life-expectancy': annualLifeExpectancy,
  'monthly-insurance-market': monthlyInsuranceMarket,
  'monthly-tax-revenue': monthlyTaxRevenue,
  'annual-income-tax': annualIncomeTax,
  'land-price': landPrice,
  'monthly-loan-balance': monthlyLoanBalance,
  'monthly-fund-expense': monthlyFundExpense,
  'insurer-financial': insurerFinancial,
  'monthly-ownership-registration': monthlyOwnershipRegistration,
  'monthly-building-start': monthlyBuildingStart,
  'monthly-taipei-housing-price-index': monthlyTaipeiHousingPriceIndex,
  'monthly-consumer-loan-balance': monthlyConsumerLoanBalance,
  'monthly-youth-home-loan': monthlyYouthHomeLoan,
  'monthly-township-population': monthlyTownshipPopulation,
  'monthly-unemployment-rate': monthlyUnemploymentRate,
  'quarterly-gdp': quarterlyGdp,
  'quarterly-gdp-expenditure': quarterlyGdpExpenditure,
  'quarterly-insurer-dispute': quarterlyInsurerDispute,
  'quarterly-us-gnp-deflator': quarterlyUsGnpDeflator,
  'us-policy-rate': usPolicyRate,
};

// 重跑一段日期（scripts/replayIngest.ts）：SITCA 三支的檔案只涵蓋最近 2 個交易日／當月／約一個月的配息基準日，TAIBIR 是最近 30 個交易日，期交所的部位只有最新一個交易日（Put/Call 比約一個月），戶政司一次只抓
// 幾個月，評議中心、新青安、勞退投資類別、職業薪資、初任薪資、買房單價分位數、各銀行逾放、信用卡收費只有最新一期，區間裡每一次都要依序重跑；
// 其他來源每個檔就是整段歷史，只重跑最後一次就好（依序全跑，最後留下的也是最後那次）。
const SNAPSHOT_WINDOW_DATASETS = new Set([
  fundDailyNav,
  fundBasicInfo,
  fundDistribution,
  dailyFuturesInstitutionalPosition,
  dailyFuturesLargeTraderPosition,
  dailyTaiexOptionPutCallRatio,
  dailyTaibirRate,
  monthlyYouthHomeLoan,
  monthlyTownshipPopulation,
  pension,
  monthlyFundExpense,
  monthlyLaborFundSectorWeight,
  quarterlyInsurerDispute,
  annualOccupationSalary,
  annualStartingSalary,
  homeContract, // 逐筆的是整段，分位數只有最新一季
  monthlyBankAssetQuality,
  creditCardIssuerTerm,
  realEstateTransaction, // 每次只抓新的幾批
]);
export const pickRunsToReplay = <T>(dataset: string, runsInOrder: T[]): T[] =>
  SNAPSHOT_WINDOW_DATASETS.has(dataset) ? runsInOrder : runsInOrder.slice(-1);
