import { Router } from 'ultimate-express';
import rootRouter from '@/domains/system/root';
import govBondYield10yRouter from '@/domains/govBondYield10y/route';
import monthlyMoneyMarketRateRouter from '@/domains/monthlyMoneyMarketRate/route';
import quarterlyGdpExpenditureRouter from '@/domains/quarterlyGdpExpenditure/route';
import monthlyFiveMajorBankRateRouter from '@/domains/monthlyFiveMajorBankRate/route';
import cbcPolicyRateRouter from '@/domains/cbcPolicyRate/route';
import monthlyMonetaryAggregateRouter from '@/domains/monthlyMonetaryAggregate/route';
import dailyUsdTwdRateRouter from '@/domains/dailyUsdTwdRate/route';
import quarterlyUsGnpDeflatorRouter from '@/domains/quarterlyUsGnpDeflator/route';
import usPolicyRateRouter from '@/domains/usPolicyRate/route';
import ecbPolicyRateRouter from '@/domains/ecbPolicyRate/route';
import monthlyStockMarketSummaryRouter from '@/domains/monthlyStockMarketSummary/route';
import monthlyCpiRouter from '@/domains/monthlyCpi/route';
import quarterlyGdpRouter from '@/domains/quarterlyGdp/route';
import monthlyUnemploymentRateRouter from '@/domains/monthlyUnemploymentRate/route';
import monthlyBusinessCycleIndicatorRouter from '@/domains/monthlyBusinessCycleIndicator/route';
import businessCycleReferenceDateRouter from '@/domains/businessCycleReferenceDate/route';
import fundBasicInfoRouter from '@/domains/fundBasicInfo/route';
import fundDailyNavRouter from '@/domains/fundDailyNav/route';
import fundDistributionRouter from '@/domains/fundDistribution/route';
import financialInstitutionPostedRateRouter from '@/domains/financialInstitutionPostedRate/route';
import monthlyNewLoanRouter from '@/domains/monthlyNewLoan/route';
import bankPrepaymentPenaltyRouter from '@/domains/bankPrepaymentPenalty/route';
import monthlyPurchasingManagersIndexRouter from '@/domains/monthlyPurchasingManagersIndex/route';
import monthlyExportOrderRouter from '@/domains/monthlyExportOrder/route';
import monthlyExchangeRateRouter from '@/domains/monthlyExchangeRate/route';
import dailyUsTreasuryYield10yRouter from '@/domains/dailyUsTreasuryYield10y/route';
import dailyWtiCrudeOilPriceRouter from '@/domains/dailyWtiCrudeOilPrice/route';
import quarterlyInsurerDisputeRouter from '@/domains/quarterlyInsurerDispute/route';
import monthlyLaborPensionFundReturnRouter from '@/domains/monthlyLaborPensionFundReturn/route';
import monthlyLaborFundSectorWeightRouter from '@/domains/monthlyLaborFundSectorWeight/route';
import monthlyBuildingPermitRouter from '@/domains/monthlyBuildingPermit/route';
import monthlyBuildingSaleRegistrationRouter from '@/domains/monthlyBuildingSaleRegistration/route';
import monthlyFiveMajorBankNewLoanRouter from '@/domains/monthlyFiveMajorBankNewLoan/route';
import monthlyCreditCardSpendingRouter from '@/domains/monthlyCreditCardSpending/route';
import monthlyTradeValueRouter from '@/domains/monthlyTradeValue/route';
import medicalProductPermitRouter from '@/domains/medicalProductPermit/route';
import inventionPatentRouter from '@/domains/inventionPatent/route';
import inventionPatentTransferRouter from '@/domains/inventionPatentTransfer/route';
import monthlySalaryRouter from '@/domains/monthlySalary/route';
import annualOccupationSalaryRouter from '@/domains/annualOccupationSalary/route';
import annualStartingSalaryRouter from '@/domains/annualStartingSalary/route';
import homeContractRouter from '@/domains/homeContract/route';
import realEstateTransactionRouter from '@/domains/realEstateTransaction/route';
import quarterlyDepositLoanRateRouter from '@/domains/quarterlyDepositLoanRate/route';
import monthlyDomesticBankOverdueLoanRouter from '@/domains/monthlyDomesticBankOverdueLoan/route';
import monthlyBankAssetQualityRouter from '@/domains/monthlyBankAssetQuality/route';
import monthlyCreditCardIssuerStatisticRouter from '@/domains/monthlyCreditCardIssuerStatistic/route';
import creditCardIssuerTermRouter from '@/domains/creditCardIssuerTerm/route';
import bimonthlyBusinessSalesRouter from '@/domains/bimonthlyBusinessSales/route';
import monthlyEinvoiceSalesRouter from '@/domains/monthlyEinvoiceSales/route';
import monthlyWholesaleRetailFoodSalesRouter from '@/domains/monthlyWholesaleRetailFoodSales/route';
import annualHouseholdFinanceRouter from '@/domains/annualHouseholdFinance/route';
import pensionRouter from '@/domains/pension/route';
import annualLifeExpectancyRouter from '@/domains/annualLifeExpectancy/route';
import monthlyInsuranceMarketRouter from '@/domains/monthlyInsuranceMarket/route';
import monthlyTaxRevenueRouter from '@/domains/monthlyTaxRevenue/route';
import annualIncomeTaxRouter from '@/domains/annualIncomeTax/route';
import landPriceRouter from '@/domains/landPrice/route';
import monthlyLoanBalanceRouter from '@/domains/monthlyLoanBalance/route';
import monthlyFundExpenseRouter from '@/domains/monthlyFundExpense/route';
import insurerFinancialRouter from '@/domains/insurerFinancial/route';
import monthlyOwnershipRegistrationRouter from '@/domains/monthlyOwnershipRegistration/route';
import monthlyBuildingStartRouter from '@/domains/monthlyBuildingStart/route';
import monthlyTaipeiHousingPriceIndexRouter from '@/domains/monthlyTaipeiHousingPriceIndex/route';
import monthlyConsumerLoanBalanceRouter from '@/domains/monthlyConsumerLoanBalance/route';
import monthlyYouthHomeLoanRouter from '@/domains/monthlyYouthHomeLoan/route';
import monthlyTownshipPopulationRouter from '@/domains/monthlyTownshipPopulation/route';
import dailyFuturesInstitutionalPositionRouter from '@/domains/dailyFuturesInstitutionalPosition/route';
import dailyFuturesLargeTraderPositionRouter from '@/domains/dailyFuturesLargeTraderPosition/route';
import dailyTaiexOptionPutCallRatioRouter from '@/domains/dailyTaiexOptionPutCallRatio/route';
import dailyTaibirRateRouter from '@/domains/dailyTaibirRate/route';
import monthlyConstructionCostIndexRouter from '@/domains/monthlyConstructionCostIndex/route';
import { requireTaskSecret } from '@/shared/middleware';
import { ingestRateLimit } from '@/shared/rateLimiter';
import { bronzeRun } from '@/shared/bronzeRun';
import { ingestGroup } from '@/shared/ingestGroupHandler';
// 每新增一個 domain，在這裡 import 其 route.ts 並掛進 ingestRouter。
//
// 2026-10-07 起 gov-ts 只有 /api/ingest，而且每一支都是排程觸發的——沒有查詢面，也沒有需要
// 外部帶 body 呼叫的端點。
//
// 三波移除的紀錄：
// - 2026-10-02 拿掉 /api/query 的 7 支端點（companyProfile 查詢、companyBusinessItems、
//   taxIndustryClassification）。查過 twse-ts / tpex-ts / mops-ts / analysis-ts / bff-ts 都沒有呼叫。
// - 2026-10-07 拿掉公司產業分類整組（companyProfile 的 ingest、companyIndustryClassification、
//   GCIS adapter、三張表與 export view）。那組是為了「用財政部稅籍行業別做公司產業分類」而建的，
//   唯一的下游是 analysis-ts 的 Altman Z″ 製造業判斷；analysis-ts 2026-10-07 改用交易所類股，
//   兩市統一，不再讀 gov 任何產業分類 view（理由是上市用稅籍、上櫃用交易所分類會讓兩市的
//   「非製造業」定義不一致）。使用者裁定整組刪除。要重建的話 git 歷史在 7490e4d 之前。
// - 2026-11-13 拿掉勞動部仲介三支（labor-broker-license、labor-broker-evaluation、labor-broker-tax-registration，
//   連同勞動部和財政部稅籍檔的 adapter）。9/22 收進來是留給數據中台串接，但一直沒有服務讀；11-12 先停排程，
//   使用者 11-13 裁定刪除。三個 export view 和底層表 11-16 由 migration 20261116010000 刪掉。要重建的話看 17f93cb。
//
// ingestRouter 整層掛了 requireTaskSecret + ingestRateLimit（跟 oingg-mops-ts 的做法一致：掛在
// router 層級一次涵蓋全部現有跟未來的 /api/ingest/*，不用每個 route.ts 各自標註）——這幾個端點會
// 真的去打 CBC/主計總處/SITCA 等上游，
// 沒有保護的話任何人知道 URL 就能觸發，見 README 的 Setup 一節（TASK_SECRET）。

const router = Router();

// --- System & Root Routes ---
router.use(rootRouter);

// --- API Routes ---
const ingestRouter = Router();
ingestRouter.use(requireTaskSecret, ingestRateLimit, bronzeRun); // bronzeRun：原始回應存進銅層，見 shared/bronze.ts
ingestRouter.use(govBondYield10yRouter);
ingestRouter.use(monthlyMoneyMarketRateRouter);
ingestRouter.use(monthlyFiveMajorBankRateRouter);
ingestRouter.use(cbcPolicyRateRouter);
ingestRouter.use(monthlyMonetaryAggregateRouter);
ingestRouter.use(dailyUsdTwdRateRouter);
ingestRouter.use(quarterlyUsGnpDeflatorRouter);
ingestRouter.use(usPolicyRateRouter);
ingestRouter.use(ecbPolicyRateRouter);
ingestRouter.use(monthlyStockMarketSummaryRouter);
ingestRouter.use(monthlyCpiRouter);
ingestRouter.use(quarterlyGdpRouter);
ingestRouter.use(quarterlyGdpExpenditureRouter);
ingestRouter.use(monthlyUnemploymentRateRouter);
ingestRouter.use(monthlyBusinessCycleIndicatorRouter);
ingestRouter.use(businessCycleReferenceDateRouter);
ingestRouter.use(fundBasicInfoRouter);
ingestRouter.use(fundDailyNavRouter);
ingestRouter.use(fundDistributionRouter);
ingestRouter.use(financialInstitutionPostedRateRouter);
ingestRouter.use(monthlyNewLoanRouter);
ingestRouter.use(bankPrepaymentPenaltyRouter);
ingestRouter.use(monthlyPurchasingManagersIndexRouter);
ingestRouter.use(monthlyExportOrderRouter);
ingestRouter.use(monthlyExchangeRateRouter);
ingestRouter.use(dailyUsTreasuryYield10yRouter);
ingestRouter.use(dailyWtiCrudeOilPriceRouter);
ingestRouter.use(quarterlyInsurerDisputeRouter);
ingestRouter.use(monthlyLaborPensionFundReturnRouter);
ingestRouter.use(monthlyLaborFundSectorWeightRouter);
ingestRouter.use(monthlyBuildingPermitRouter);
ingestRouter.use(monthlyBuildingSaleRegistrationRouter);
ingestRouter.use(monthlyFiveMajorBankNewLoanRouter);
ingestRouter.use(monthlyCreditCardSpendingRouter);
ingestRouter.use(monthlyTradeValueRouter);
ingestRouter.use(medicalProductPermitRouter);
ingestRouter.use(inventionPatentRouter);
ingestRouter.use(inventionPatentTransferRouter);
ingestRouter.use(monthlySalaryRouter);
ingestRouter.use(annualOccupationSalaryRouter);
ingestRouter.use(annualStartingSalaryRouter);
ingestRouter.use(homeContractRouter);
ingestRouter.use(realEstateTransactionRouter);
ingestRouter.use(quarterlyDepositLoanRateRouter);
ingestRouter.use(monthlyDomesticBankOverdueLoanRouter);
ingestRouter.use(monthlyBankAssetQualityRouter);
ingestRouter.use(monthlyCreditCardIssuerStatisticRouter);
ingestRouter.use(creditCardIssuerTermRouter);
ingestRouter.use(bimonthlyBusinessSalesRouter);
ingestRouter.use(monthlyEinvoiceSalesRouter);
ingestRouter.use(monthlyWholesaleRetailFoodSalesRouter);
ingestRouter.use(annualHouseholdFinanceRouter);
ingestRouter.use(pensionRouter);
ingestRouter.use(annualLifeExpectancyRouter);
ingestRouter.use(monthlyInsuranceMarketRouter);
ingestRouter.use(monthlyTaxRevenueRouter);
ingestRouter.use(annualIncomeTaxRouter);
ingestRouter.use(landPriceRouter);
ingestRouter.use(monthlyLoanBalanceRouter);
ingestRouter.use(monthlyFundExpenseRouter);
ingestRouter.use(insurerFinancialRouter);
ingestRouter.use(monthlyOwnershipRegistrationRouter);
ingestRouter.use(monthlyBuildingStartRouter);
ingestRouter.use(monthlyTaipeiHousingPriceIndexRouter);
ingestRouter.use(monthlyConsumerLoanBalanceRouter);
ingestRouter.use(monthlyYouthHomeLoanRouter);
ingestRouter.use(monthlyTownshipPopulationRouter);
ingestRouter.use(dailyTaibirRateRouter);
ingestRouter.use(dailyFuturesInstitutionalPositionRouter);
ingestRouter.use(dailyFuturesLargeTraderPositionRouter);
ingestRouter.use(dailyTaiexOptionPutCallRatioRouter);
ingestRouter.use(monthlyConstructionCostIndexRouter);

router.use('/api/ingest', ingestRouter);
// 排程打的是這個：一支排程依序抓一組資料集，見 shared/ingestGroups.ts
router.post('/api/ingest-group/:group', requireTaskSecret, ingestRateLimit, (req, res, next) => void ingestGroup(req, res).catch(next));

export default router;
