import { describe, it, expect, vi, beforeEach } from 'vitest';
import { INGEST_GROUPS, UNSCHEDULED } from '@/shared/ingestGroups';

// 匯入端點的回應：狀態碼、訊息、收不收 force。排程只看狀態碼，訊息和 log 前綴是查問題時看的。
type Handler = (req: { body?: unknown }, res: FakeRes, next: (error?: unknown) => void) => Promise<unknown>;
const { handlers, ingest } = vi.hoisted(() => ({ handlers: new Map<string, Handler>(), ingest: vi.fn() }));

vi.mock('ultimate-express', () => ({
  Router: () => ({ post: (path: string, ...chain: Handler[]) => handlers.set(path, chain.at(-1)!), use: () => {} }),
}));
vi.mock('@/domains/govBondYield10y/service', () => ({ ingestMonthlyGovBondYield10y: ingest }));
vi.mock('@/domains/monthlyFiveMajorBankRate/service', () => ({ ingestMonthlyFiveMajorBankRate: ingest }));
vi.mock('@/domains/monthlyMonetaryAggregate/service', () => ({ ingestMonthlyMonetaryAggregate: ingest }));
vi.mock('@/domains/dailyUsdTwdRate/service', () => ({ ingestDailyUsdTwdRate: ingest }));
vi.mock('@/domains/monthlyStockMarketSummary/service', () => ({ ingestMonthlyStockMarketSummary: ingest }));
vi.mock('@/domains/cbcPolicyRate/service', () => ({ ingestCbcPolicyRate: ingest }));
vi.mock('@/domains/monthlyMoneyMarketRate/service', () => ({ ingestMonthlyMoneyMarketRate: ingest }));
vi.mock('@/domains/usPolicyRate/service', () => ({ ingestUsPolicyRate: ingest }));
vi.mock('@/domains/ecbPolicyRate/service', () => ({ ingestEcbPolicyRate: ingest }));
vi.mock('@/domains/quarterlyUsGnpDeflator/service', () => ({ ingestQuarterlyUsGnpDeflator: ingest }));
vi.mock('@/domains/monthlyCpi/service', () => ({ ingestMonthlyCpi: ingest }));
vi.mock('@/domains/monthlyUnemploymentRate/service', () => ({ ingestMonthlyUnemploymentRate: ingest }));
vi.mock('@/domains/quarterlyGdp/service', () => ({ ingestQuarterlyGdp: ingest }));
vi.mock('@/domains/quarterlyGdpExpenditure/service', () => ({ ingestQuarterlyGdpExpenditure: ingest }));
vi.mock('@/domains/monthlyBusinessCycleIndicator/service', () => ({ ingestMonthlyBusinessCycleIndicator: ingest }));
vi.mock('@/domains/businessCycleReferenceDate/service', () => ({ ingestBusinessCycleReferenceDate: ingest }));
vi.mock('@/domains/fundBasicInfo/service', () => ({ ingestFundBasicInfo: ingest }));
vi.mock('@/domains/fundDailyNav/service', () => ({ ingestFundDailyNav: ingest }));
vi.mock('@/domains/fundDistribution/service', () => ({ ingestFundDistribution: ingest }));
vi.mock('@/domains/financialInstitutionPostedRate/service', () => ({ ingestFinancialInstitutionPostedRate: ingest }));
vi.mock('@/domains/monthlyNewLoan/service', () => ({ ingestMonthlyNewLoan: ingest }));
vi.mock('@/domains/bankPrepaymentPenalty/service', () => ({ ingestBankPrepaymentPenalty: ingest }));
vi.mock('@/domains/monthlyPurchasingManagersIndex/service', () => ({ ingestMonthlyPurchasingManagersIndex: ingest }));
vi.mock('@/domains/monthlyExportOrder/service', () => ({ ingestMonthlyExportOrder: ingest }));
vi.mock('@/domains/monthlyExchangeRate/service', () => ({ ingestMonthlyExchangeRate: ingest }));
vi.mock('@/domains/dailyUsTreasuryYield10y/service', () => ({ ingestDailyUsTreasuryYield10y: ingest }));
vi.mock('@/domains/dailyWtiCrudeOilPrice/service', () => ({ ingestDailyWtiCrudeOilPrice: ingest }));
vi.mock('@/domains/quarterlyInsurerDispute/service', () => ({ ingestQuarterlyInsurerDispute: ingest }));
vi.mock('@/domains/monthlyLaborPensionFundReturn/service', () => ({ ingestMonthlyLaborPensionFundReturn: ingest }));
vi.mock('@/domains/monthlyLaborFundSectorWeight/service', () => ({ ingestMonthlyLaborFundSectorWeight: ingest }));
vi.mock('@/domains/monthlyBuildingPermit/service', () => ({ ingestMonthlyBuildingPermit: ingest }));
vi.mock('@/domains/monthlyBuildingSaleRegistration/service', () => ({ ingestMonthlyBuildingSaleRegistration: ingest }));
vi.mock('@/domains/dailyFuturesInstitutionalPosition/service', () => ({ ingestDailyFuturesInstitutionalPosition: ingest }));
vi.mock('@/domains/dailyFuturesLargeTraderPosition/service', () => ({ ingestDailyFuturesLargeTraderPosition: ingest }));
vi.mock('@/domains/dailyTaiexOptionPutCallRatio/service', () => ({ ingestDailyTaiexOptionPutCallRatio: ingest }));
vi.mock('@/domains/dailyTaibirRate/service', () => ({ ingestDailyTaibirRate: ingest }));
vi.mock('@/domains/bimonthlyBusinessSales/service', () => ({ ingestBimonthlyBusinessSales: ingest }));
vi.mock('@/domains/monthlyEinvoiceSales/service', () => ({ ingestMonthlyEinvoiceSales: ingest }));
vi.mock('@/domains/monthlyWholesaleRetailFoodSales/service', () => ({ ingestMonthlyWholesaleRetailFoodSales: ingest }));
vi.mock('@/domains/monthlyOwnershipRegistration/service', () => ({ ingestMonthlyOwnershipRegistration: ingest }));
vi.mock('@/domains/monthlyBuildingStart/service', () => ({ ingestMonthlyBuildingStart: ingest }));
vi.mock('@/domains/monthlyTaipeiHousingPriceIndex/service', () => ({ ingestMonthlyTaipeiHousingPriceIndex: ingest }));
vi.mock('@/domains/monthlyConsumerLoanBalance/service', () => ({ ingestMonthlyConsumerLoanBalance: ingest }));
vi.mock('@/domains/monthlyYouthHomeLoan/service', () => ({ ingestMonthlyYouthHomeLoan: ingest }));
vi.mock('@/domains/monthlyTownshipPopulation/service', () => ({ ingestMonthlyTownshipPopulation: ingest }));
vi.mock('@/domains/monthlyLoanBalance/service', () => ({ ingestMonthlyLoanBalance: ingest }));
vi.mock('@/domains/monthlyFundExpense/service', () => ({ ingestMonthlyFundExpense: ingest }));
vi.mock('@/domains/insurerFinancial/service', () => ({ ingestInsurerFinancial: ingest }));
vi.mock('@/domains/pension/service', () => ({ ingestPension: ingest }));
vi.mock('@/domains/annualLifeExpectancy/service', () => ({ ingestAnnualLifeExpectancy: ingest }));
vi.mock('@/domains/monthlyInsuranceMarket/service', () => ({ ingestMonthlyInsuranceMarket: ingest }));
vi.mock('@/domains/monthlyTaxRevenue/service', () => ({ ingestMonthlyTaxRevenue: ingest }));
vi.mock('@/domains/annualIncomeTax/service', () => ({ ingestAnnualIncomeTax: ingest }));
vi.mock('@/domains/landPrice/service', () => ({ ingestLandPrice: ingest }));
vi.mock('@/domains/annualHouseholdFinance/service', () => ({ ingestAnnualHouseholdFinance: ingest }));
vi.mock('@/domains/monthlyTradeValue/service', () => ({ ingestMonthlyTradeValue: ingest }));
vi.mock('@/domains/medicalProductPermit/service', () => ({ ingestMedicalProductPermit: ingest }));
vi.mock('@/domains/inventionPatent/service', () => ({ ingestInventionPatent: ingest }));
vi.mock('@/domains/inventionPatentTransfer/service', () => ({ ingestInventionPatentTransfer: ingest }));
vi.mock('@/domains/monthlySalary/service', () => ({ ingestMonthlySalary: ingest }));
vi.mock('@/domains/annualOccupationSalary/service', () => ({ ingestAnnualOccupationSalary: ingest }));
vi.mock('@/domains/annualStartingSalary/service', () => ({ ingestAnnualStartingSalary: ingest }));
vi.mock('@/domains/homeContract/service', () => ({ ingestHomeContract: ingest }));
vi.mock('@/domains/realEstateTransaction/service', () => ({ ingestRealEstateTransaction: ingest }));
vi.mock('@/domains/quarterlyDepositLoanRate/service', () => ({ ingestQuarterlyDepositLoanRate: ingest }));
vi.mock('@/domains/monthlyDomesticBankOverdueLoan/service', () => ({ ingestMonthlyDomesticBankOverdueLoan: ingest }));
vi.mock('@/domains/monthlyBankAssetQuality/service', () => ({ ingestMonthlyBankAssetQuality: ingest }));
vi.mock('@/domains/monthlyCreditCardIssuerStatistic/service', () => ({ ingestMonthlyCreditCardIssuerStatistic: ingest }));
vi.mock('@/domains/creditCardIssuerTerm/service', () => ({ ingestCreditCardIssuerTerm: ingest }));
vi.mock('@/domains/monthlyCreditCardSpending/service', () => ({ ingestMonthlyCreditCardSpending: ingest }));
vi.mock('@/domains/monthlyFiveMajorBankNewLoan/service', () => ({ ingestMonthlyFiveMajorBankNewLoan: ingest }));
vi.mock('@/domains/monthlyConstructionCostIndex/service', () => ({ ingestMonthlyConstructionCostIndex: ingest }));

// 不載入 @/routes：那邊的 bronzeRun 會連帶建 Prisma，測試環境沒有 DATABASE_URL
import '@/domains/govBondYield10y/route';
import '@/domains/monthlyFiveMajorBankRate/route';
import '@/domains/monthlyMonetaryAggregate/route';
import '@/domains/dailyUsdTwdRate/route';
import '@/domains/monthlyStockMarketSummary/route';
import '@/domains/cbcPolicyRate/route';
import '@/domains/monthlyMoneyMarketRate/route';
import '@/domains/usPolicyRate/route';
import '@/domains/ecbPolicyRate/route';
import '@/domains/quarterlyUsGnpDeflator/route';
import '@/domains/monthlyCpi/route';
import '@/domains/monthlyUnemploymentRate/route';
import '@/domains/quarterlyGdp/route';
import '@/domains/quarterlyGdpExpenditure/route';
import '@/domains/monthlyBusinessCycleIndicator/route';
import '@/domains/businessCycleReferenceDate/route';
import '@/domains/fundBasicInfo/route';
import '@/domains/fundDailyNav/route';
import '@/domains/fundDistribution/route';
import '@/domains/financialInstitutionPostedRate/route';
import '@/domains/monthlyNewLoan/route';
import '@/domains/bankPrepaymentPenalty/route';
import '@/domains/monthlyPurchasingManagersIndex/route';
import '@/domains/monthlyExportOrder/route';
import '@/domains/monthlyExchangeRate/route';
import '@/domains/dailyUsTreasuryYield10y/route';
import '@/domains/dailyWtiCrudeOilPrice/route';
import '@/domains/quarterlyInsurerDispute/route';
import '@/domains/monthlyLaborPensionFundReturn/route';
import '@/domains/monthlyLaborFundSectorWeight/route';
import '@/domains/monthlyBuildingPermit/route';
import '@/domains/monthlyBuildingSaleRegistration/route';
import '@/domains/monthlyCreditCardSpending/route';
import '@/domains/monthlyTradeValue/route';
import '@/domains/medicalProductPermit/route';
import '@/domains/inventionPatent/route';
import '@/domains/inventionPatentTransfer/route';
import '@/domains/monthlySalary/route';
import '@/domains/annualOccupationSalary/route';
import '@/domains/annualStartingSalary/route';
import '@/domains/homeContract/route';
import '@/domains/realEstateTransaction/route';
import '@/domains/quarterlyDepositLoanRate/route';
import '@/domains/monthlyDomesticBankOverdueLoan/route';
import '@/domains/monthlyBankAssetQuality/route';
import '@/domains/monthlyCreditCardIssuerStatistic/route';
import '@/domains/creditCardIssuerTerm/route';
import '@/domains/annualHouseholdFinance/route';
import '@/domains/pension/route';
import '@/domains/annualLifeExpectancy/route';
import '@/domains/monthlyInsuranceMarket/route';
import '@/domains/monthlyTaxRevenue/route';
import '@/domains/annualIncomeTax/route';
import '@/domains/landPrice/route';
import '@/domains/monthlyLoanBalance/route';
import '@/domains/monthlyFundExpense/route';
import '@/domains/insurerFinancial/route';
import '@/domains/monthlyOwnershipRegistration/route';
import '@/domains/monthlyBuildingStart/route';
import '@/domains/monthlyTaipeiHousingPriceIndex/route';
import '@/domains/monthlyConsumerLoanBalance/route';
import '@/domains/monthlyYouthHomeLoan/route';
import '@/domains/monthlyTownshipPopulation/route';
import '@/domains/bimonthlyBusinessSales/route';
import '@/domains/monthlyEinvoiceSales/route';
import '@/domains/monthlyWholesaleRetailFoodSales/route';
import '@/domains/dailyFuturesInstitutionalPosition/route';
import '@/domains/dailyFuturesLargeTraderPosition/route';
import '@/domains/dailyTaiexOptionPutCallRatio/route';
import '@/domains/dailyTaibirRate/route';
import '@/domains/monthlyFiveMajorBankNewLoan/route';
import '@/domains/monthlyConstructionCostIndex/route';

interface FakeRes {
  statusCode: number;
  body: unknown;
  status: (code: number) => FakeRes;
  json: (body: unknown) => FakeRes;
}
const fakeRes = (): FakeRes => {
  const res: FakeRes = {
    statusCode: 0,
    body: undefined,
    status: (code) => ((res.statusCode = code), res),
    json: (body) => ((res.body = body), res),
  };
  return res;
};
const call = async (path: string, body?: unknown) => {
  const res = fakeRes();
  const next = vi.fn();
  await handlers.get(path)!({ body }, res, next);
  return { res, next };
};

// [路徑, 502 訊息, 200 訊息開頭, 筆數單位, console.error 前綴]
const upsertRoutes = [
  ['/gov-bond-yield-10y', 'Failed to fetch 10-year gov bond secondary market yield data from CBC.', 'Ingested 10-year gov bond secondary market yield data', 'months', 'Gov bond yield ingestion failed:'],
  ['/five-major-bank-rate', 'Failed to fetch five-major-bank deposit and base lending rates from CBC.', 'Ingested five-major-bank rates', 'months', 'Five major bank rate ingestion failed:'],
  ['/monthly-monetary-aggregate', 'Failed to fetch monetary aggregate data from CBC.', 'Ingested monetary aggregates (M1A/M1B/M2)', 'months', 'Monetary aggregate ingestion failed:'],
  ['/daily-usd-twd-rate', 'Failed to fetch USD/TWD exchange rate data from CBC.', 'Ingested USD/TWD daily rates', 'trading days', 'USD/TWD rate ingestion failed:'],
  ['/monthly-stock-market-summary', 'Failed to fetch stock market summary data from CBC.', 'Ingested monthly stock market summary', 'months', 'Stock market summary ingestion failed:'],
  ['/cbc-policy-rate', 'Failed to fetch central bank policy rate data from CBC.', 'Ingested CBC policy rate changes', 'rate-change events', 'CBC policy rate ingestion failed:'],
  ['/monthly-money-market-rate', 'Failed to fetch money market interest rates from CBC.', 'Ingested money market interest rates', 'rows', 'Money market rate ingestion failed:'],
  ['/monthly-cpi', 'Failed to fetch CPI data from DGBAS.', 'Ingested monthly CPI data', 'points', 'Monthly CPI ingestion failed:'],
  ['/monthly-unemployment-rate', 'Failed to fetch unemployment rate data from DGBAS.', 'Ingested monthly unemployment rate data', 'points', 'Monthly unemployment rate ingestion failed:'],
  ['/quarterly-gdp', 'Failed to fetch GDP data from DGBAS.', 'Ingested quarterly GDP data', 'points', 'Quarterly GDP ingestion failed:'],
  ['/quarterly-gdp-expenditure', 'Failed to fetch GDP by expenditure from DGBAS.', 'Ingested GDP by expenditure', 'rows', 'GDP by expenditure ingestion failed:'],
  ['/monthly-business-cycle-indicator', 'Failed to fetch business cycle indicator data from NDC.', 'Ingested monthly business cycle indicator data', 'points', 'Monthly business cycle indicator ingestion failed:'],
  ['/fund-basic-info', 'Failed to fetch fund basic info data from SITCA.', 'Ingested fund basic info data', 'points', 'Fund basic info ingestion failed:'],
  ['/fund-daily-nav', 'Failed to fetch fund daily NAV data from SITCA.', 'Ingested fund daily NAV data', 'points', 'Fund daily NAV ingestion failed:'],
  ['/fund-distribution', 'Failed to fetch fund distribution data from SITCA.', 'Ingested fund distribution data', 'points', 'Fund distribution ingestion failed:'],
] as const;
const rebuildRoutes = [
  ['/quarterly-us-gnp-deflator', 'Failed to fetch GNP deflator data from BEA.', 'Rebuilt US GNP deflator series', 'quarters', 'US GNP deflator ingestion failed:'],
  ['/us-policy-rate', 'Failed to fetch US federal funds target rate from the Federal Reserve.', 'Rebuilt US policy rate changes', 'events', 'US policy rate ingestion failed:'],
  ['/ecb-policy-rate', 'Failed to fetch ECB key interest rates from the ECB Data Portal.', 'Rebuilt ECB policy rate changes', 'events', 'ECB policy rate ingestion failed:'],
  ['/business-cycle-reference-date', 'Failed to fetch business cycle reference dates from NDC.', 'Rebuilt business cycle reference dates', 'cycles', 'Business cycle reference date ingestion failed:'],
  ['/financial-institution-posted-rate', 'Failed to fetch posted deposit and lending rates from CBC.', 'Rebuilt posted deposit and lending rates', 'rows', 'Posted rate ingestion failed:'],
  ['/monthly-new-loan', 'Failed to fetch new mortgage and personal loan statistics from JCIC.', 'Rebuilt monthly new loan statistics', 'rows', 'Monthly new loan ingestion failed:'],
  ['/bank-prepayment-penalty', 'Failed to read the bundled bank prepayment penalty file.', 'Rebuilt bank prepayment penalty terms', 'banks', 'Bank prepayment penalty ingestion failed:'],
  ['/monthly-purchasing-managers-index', 'Failed to fetch purchasing managers index from NDC.', 'Ingested purchasing managers index', 'months', 'Purchasing managers index ingestion failed:'],
  ['/monthly-export-order', 'Failed to fetch export orders from MOEA.', 'Ingested export orders', 'months', 'Export order ingestion failed:'],
  ['/monthly-exchange-rate', 'Failed to fetch exchange rates from BIS.', 'Ingested effective and USD exchange rates', 'rows', 'Exchange rate ingestion failed:'],
  ['/daily-us-treasury-yield-10y', 'Failed to fetch the 10-year Treasury yield from the US Treasury.', 'Ingested US 10-year Treasury yields', 'days', 'US Treasury yield ingestion failed:'],
  ['/daily-wti-crude-oil-price', 'Failed to fetch the WTI crude oil price from EIA.', 'Ingested WTI crude oil prices', 'days', 'WTI crude oil price ingestion failed:'],
  ['/quarterly-insurer-dispute', 'Failed to fetch insurer disputes from the Financial Ombudsman Institution.', 'Ingested insurer disputes', 'insurers', 'Insurer dispute ingestion failed:'],
  ['/monthly-labor-pension-fund-return', 'Failed to fetch labor pension fund returns from the Ministry of Labor.', 'Ingested labor pension fund returns', 'months', 'Labor pension fund return ingestion failed:'],
  ['/monthly-labor-fund-sector-weight', 'Failed to fetch labor fund sector weights from the Ministry of Labor.', 'Ingested labor fund sector weights', 'sectors', 'Labor fund sector weight ingestion failed:'],
  ['/monthly-building-permit', 'Failed to fetch building permits from the Ministry of the Interior.', 'Ingested building permits', 'rows', 'Building permit ingestion failed:'],
  ['/monthly-building-sale-registration', 'Failed to fetch building sale registrations from the Ministry of the Interior.', 'Ingested building sale registrations', 'rows', 'Building sale registration ingestion failed:'],
  ['/daily-futures-institutional-position', 'Failed to fetch institutional futures positions from TAIFEX.', 'Ingested institutional futures positions', 'rows', 'Institutional futures position ingestion failed:'],
  ['/daily-futures-large-trader-position', 'Failed to fetch large trader futures positions from TAIFEX.', 'Ingested large trader futures positions', 'rows', 'Large trader futures position ingestion failed:'],
  ['/daily-taiex-option-put-call-ratio', 'Failed to fetch the TAIEX option put/call ratio from TAIFEX.', 'Ingested TAIEX option put/call ratios', 'days', 'TAIEX option put/call ratio ingestion failed:'],
  ['/daily-taibir-rate', 'Failed to fetch TAIBIR rates from TDCC.', 'Ingested TAIBIR rates', 'rows', 'TAIBIR rate ingestion failed:'],
  ['/bimonthly-business-sales', 'Failed to fetch business sales from the Ministry of Finance.', 'Ingested business sales', 'rows', 'Business sales ingestion failed:'],
  ['/monthly-einvoice-sales', 'Failed to fetch e-invoice sales from the Ministry of Finance.', 'Ingested e-invoice sales', 'rows', 'E-invoice sales ingestion failed:'],
  ['/monthly-wholesale-retail-food-sales', 'Failed to fetch wholesale, retail and food service sales from MOEA.', 'Ingested wholesale, retail and food service sales', 'rows', 'Wholesale, retail and food service sales ingestion failed:'],
  ['/monthly-ownership-registration', 'Failed to fetch ownership registrations from the Ministry of the Interior.', 'Ingested ownership registrations', 'rows', 'Ownership registration ingestion failed:'],
  ['/monthly-building-start', 'Failed to fetch building starts from the Ministry of the Interior.', 'Ingested building starts', 'rows', 'Building start ingestion failed:'],
  ['/monthly-taipei-housing-price-index', 'Failed to fetch the Taipei housing price index.', 'Ingested the Taipei housing price index', 'rows', 'Taipei housing price index ingestion failed:'],
  ['/monthly-consumer-loan-balance', 'Failed to fetch consumer loan balances from CBC.', 'Ingested consumer loan balances', 'rows', 'Consumer loan balance ingestion failed:'],
  ['/monthly-youth-home-loan', 'Failed to fetch youth home loans from the National Treasury Administration.', 'Ingested youth home loans', 'rows', 'Youth home loan ingestion failed:'],
  ['/monthly-township-population', 'Failed to fetch township populations from the Department of Household Registration.', 'Ingested township populations', 'rows', 'Township population ingestion failed:'],
  ['/monthly-loan-balance', 'Failed to fetch loan balances from JCIC.', 'Ingested loan balances', 'rows', 'Loan balance ingestion failed:'],
  ['/monthly-fund-expense', 'Failed to fetch fund expenses from SITCA.', 'Ingested fund expenses', 'rows', 'Fund expense ingestion failed:'],
  ['/insurer-financial', 'Failed to fetch insurer financials from the Insurance Bureau.', 'Ingested insurer financials', 'rows', 'Insurer financial ingestion failed:'],
  ['/pension', 'Failed to fetch pension data from the Ministry of Labor.', 'Ingested pension data', 'rows', 'Pension ingestion failed:'],
  ['/annual-life-expectancy', 'Failed to fetch life expectancies from the Ministry of the Interior.', 'Ingested life expectancies', 'rows', 'Life expectancy ingestion failed:'],
  ['/monthly-insurance-market', 'Failed to fetch insurance market data from the Taiwan Insurance Institute.', 'Ingested insurance market data', 'rows', 'Insurance market ingestion failed:'],
  ['/monthly-tax-revenue', 'Failed to fetch tax revenues from the Ministry of Finance.', 'Ingested tax revenues', 'rows', 'Tax revenue ingestion failed:'],
  ['/annual-income-tax', 'Failed to fetch income tax statistics from the Ministry of Finance.', 'Ingested income tax statistics', 'rows', 'Income tax ingestion failed:'],
  ['/land-price', 'Failed to fetch land prices from the Ministry of the Interior.', 'Ingested land prices', 'rows', 'Land price ingestion failed:'],
  ['/annual-household-finance', 'Failed to fetch household finances from DGBAS.', 'Ingested household finances', 'rows', 'Household finance ingestion failed:'],
  ['/monthly-trade-value', 'Failed to fetch trade values from the Ministry of Finance.', 'Ingested trade values', 'rows', 'Trade value ingestion failed:'],
  ['/medical-product-permit', 'Failed to fetch medical product permits from the Food and Drug Administration.', 'Ingested medical product permits', 'permits', 'Medical product permit ingestion failed:'],
  ['/invention-patent', 'Failed to fetch invention patents from the Intellectual Property Office.', 'Ingested invention patents', 'patents', 'Invention patent ingestion failed:'],
  ['/invention-patent-transfer', 'Failed to fetch invention patent transfers from the Intellectual Property Office.', 'Ingested invention patent transfers', 'transfers', 'Invention patent transfer ingestion failed:'],
  ['/monthly-salary', 'Failed to fetch monthly salaries from DGBAS.', 'Ingested monthly salaries', 'rows', 'Monthly salary ingestion failed:'],
  ['/annual-occupation-salary', 'Failed to fetch occupation salaries from the Ministry of Labor.', 'Ingested occupation salaries', 'rows', 'Occupation salary ingestion failed:'],
  ['/annual-starting-salary', 'Failed to fetch starting salaries from the Ministry of Labor.', 'Ingested starting salaries', 'rows', 'Starting salary ingestion failed:'],
  ['/real-estate-transaction', 'Failed to fetch real estate transactions from the Ministry of the Interior.', 'Ingested real estate transactions', 'rows', 'Real estate transaction ingestion failed:'],
  ['/home-contract', 'Failed to fetch home contracts from the Joint Credit Information Center.', 'Ingested home contracts', 'rows', 'Home contract ingestion failed:'],
  ['/quarterly-deposit-loan-rate', 'Failed to fetch deposit and loan rates from the central bank.', 'Ingested deposit and loan rates', 'rows', 'Deposit and loan rate ingestion failed:'],
  ['/monthly-domestic-bank-overdue-loan', 'Failed to fetch domestic bank overdue loans from the central bank.', 'Ingested domestic bank overdue loans', 'rows', 'Domestic bank overdue loan ingestion failed:'],
  ['/monthly-bank-asset-quality', 'Failed to fetch bank asset quality from the Banking Bureau.', 'Ingested bank asset quality', 'rows', 'Bank asset quality ingestion failed:'],
  ['/monthly-credit-card-issuer-statistic', 'Failed to fetch credit card issuer statistics from the Banking Bureau.', 'Ingested credit card issuer statistics', 'rows', 'Credit card issuer statistic ingestion failed:'],
  ['/credit-card-issuer-term', 'Failed to fetch credit card terms from the Banking Bureau.', 'Ingested credit card terms', 'rows', 'Credit card term ingestion failed:'],
  ['/monthly-credit-card-spending', 'Failed to fetch credit card spending from NCCC.', 'Ingested credit card spending', 'rows', 'Credit card spending ingestion failed:'],
  ['/monthly-five-major-bank-new-loan', 'Failed to fetch new loans of the five major banks from CBC.', 'Ingested new loans of the five major banks', 'rows', 'Five major bank new loan ingestion failed:'],
  ['/monthly-construction-cost-index', 'Failed to fetch construction cost indices from DGBAS.', 'Ingested construction cost indices', 'rows', 'Construction cost index ingestion failed:'],
] as const;

const failure = { success: false, totalPoints: 0, fetched: 0, skipped: 0, error: 'HTTP 502' };
const errorLog = vi.spyOn(console, 'error').mockImplementation(() => {});
beforeEach(() => vi.clearAllMocks());

describe('ingest routes', () => {
  it('every dataset has exactly one handler', () => {
    const scheduled = [...new Set([...Object.values(INGEST_GROUPS).flat(), ...UNSCHEDULED])].map((job) => `/${job}`);
    expect([...handlers.keys()].sort()).toEqual(scheduled.sort());
    expect([...upsertRoutes, ...rebuildRoutes].map((r) => r[0]).sort()).toEqual(scheduled.sort());
  });

  describe.each(upsertRoutes)('%s (upsert, takes force)', (path, failed, done, unit, logLabel) => {
    it('defaults force to false and summarises the counts', async () => {
      const result = { success: true, totalPoints: 10, fetched: 3, skipped: 7 };
      ingest.mockResolvedValue(result);
      const { res } = await call(path);
      expect(ingest).toHaveBeenCalledWith(false);
      expect(res.statusCode).toBe(200);
      expect(res.body).toEqual({ message: `${done}: 3 fetched, 7 skipped (of 10 ${unit} total).`, ...result });
    });

    it('passes force through', async () => {
      ingest.mockResolvedValue({ success: true, totalPoints: 1, fetched: 1, skipped: 0 });
      await call(path, { force: true });
      expect(ingest).toHaveBeenCalledWith(true);
    });

    it('rejects a malformed body without ingesting', async () => {
      const { res } = await call(path, { force: 'yes' });
      expect(ingest).not.toHaveBeenCalled();
      expect(res.statusCode).toBe(400);
      expect(res.body).toMatchObject({ message: 'Invalid request body.', errors: expect.any(Object) });
    });

    it('answers 502 when the source fails', async () => {
      ingest.mockResolvedValue(failure);
      const { res } = await call(path);
      expect(res.statusCode).toBe(502);
      expect(res.body).toEqual({ message: failed, error: 'HTTP 502' });
    });

    it('logs and forwards a thrown error', async () => {
      const error = new Error('db down');
      ingest.mockRejectedValue(error);
      const { res, next } = await call(path);
      expect(next).toHaveBeenCalledWith(error);
      expect(errorLog).toHaveBeenCalledWith(logLabel, error);
      expect(res.statusCode).toBe(0);
    });
  });

  describe.each(rebuildRoutes)('%s (rebuild, no body)', (path, failed, done, unit, logLabel) => {
    it('ignores the body and reports the total', async () => {
      const result = { success: true, totalPoints: 10 };
      ingest.mockResolvedValue(result);
      const { res } = await call(path, { force: 'yes' });
      expect(ingest).toHaveBeenCalledWith();
      expect(res.statusCode).toBe(200);
      expect(res.body).toEqual({ message: `${done}: 10 ${unit}.`, ...result });
    });

    it('answers 502 when the source fails', async () => {
      ingest.mockResolvedValue(failure);
      const { res } = await call(path);
      expect(res.statusCode).toBe(502);
      expect(res.body).toEqual({ message: failed, error: 'HTTP 502' });
    });

    it('logs and forwards a thrown error', async () => {
      const error = new Error('db down');
      ingest.mockRejectedValue(error);
      const { next } = await call(path);
      expect(next).toHaveBeenCalledWith(error);
      expect(errorLog).toHaveBeenCalledWith(logLabel, error);
    });
  });
});
