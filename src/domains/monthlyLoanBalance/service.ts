import { fetchOpenDataCsv } from '@/adapters/openData/client';
import {
  parseAnnualLoanDelinquency,
  parseConstructionLoanByRegion,
  parseCreditCardRateDistribution,
  parseLoanBalanceByAge,
  parseMortgageBalanceByCounty,
  parsePersonalLoanDistribution,
  type DistributionLoanType,
} from '@/domains/monthlyLoanBalance/parser';
import { latestDate, monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 聯徵中心在 data.gov.tw 登記的 18 個檔，每個都是整段歷史：餘額年齡別 21942、24632、32317，房貸縣市別 21944，
// 金額分布 13373～13375、21935、21937～21940、54478、54479，建築貸款 170262、170263，信用卡利率 143859，逾放比 151726（一年一次）。
const JCIC_FILES = 'https://www.jcic.org.tw/jcweb/en/services/inquiry/public/files';
// = export view 名；其他五個 view 同一次匯入寫，沒有自己的紀錄，做法同 monthlyNewLoan。
export const EXPORT_DATASET = 'v_monthly_loan_balances_by_age';

const DISTRIBUTION_FILES: [DistributionLoanType, string][] = [
  ['mortgage', 'Mortgage'],
  ['personal_loan', 'Credit'],
  ['auto_loan', 'Auto'],
  ['student_loan', 'Stut'],
  ['total', 'Total'],
];

export const ingestMonthlyLoanBalance = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const lastModified: (Date | null)[] = [];
    const load = async (file: string): Promise<string> => {
      const { content, lastModified: at } = await fetchOpenDataCsv(`${JCIC_FILES}/${file}`);
      lastModified.push(at);
      return content;
    };
    const byAge = [
      ...parseLoanBalanceByAge(await load('Mortgage_Age.CSV'), 'mortgage'),
      ...parseLoanBalanceByAge(await load('Credit_Age.CSV'), 'personal_loan'),
      ...parseLoanBalanceByAge(await load('Auto_Age.CSV'), 'auto_loan'),
    ];
    const byCounty = parseMortgageBalanceByCounty(await load('Mortgage_Location.CSV'));
    const distributions = [];
    for (const [loanType, file] of DISTRIBUTION_FILES) {
      distributions.push(...parsePersonalLoanDistribution(await load(`${file}_Amt.CSV`), loanType, 'outstanding'));
      distributions.push(...parsePersonalLoanDistribution(await load(`${file}_New_Amt.CSV`), loanType, 'new'));
    }
    const construction = parseConstructionLoanByRegion(await load('building_amt.csv'), await load('new_building_amt.csv'));
    const cardRates = parseCreditCardRateDistribution(await load('CREDITCARD_6_36.csv'));
    const delinquencies = parseAnnualLoanDelinquency(await load('NPL_1_63.csv'));
    return {
      tables: [
        { model: 'MonthlyLoanBalanceByAge', keys: ['year', 'month', 'loanType', 'ageGroup'], rows: byAge },
        { model: 'MonthlyMortgageBalanceByCounty', keys: ['year', 'month', 'countyCode'], rows: byCounty },
        { model: 'MonthlyPersonalLoanDistribution', keys: ['year', 'month', 'loanType', 'loanBasis'], rows: distributions },
        { model: 'MonthlyConstructionLoanByRegion', keys: ['year', 'month', 'regionName'], rows: construction },
        { model: 'MonthlyCreditCardRateDistribution', keys: ['year', 'month', 'rateFromPercent'], rows: cardRates },
        { model: 'AnnualLoanDelinquency', keys: ['year', 'sex', 'ageGroup', 'loanType'], rows: delinquencies },
      ],
      dates: byAge.map((p) => monthStart(p.year, p.month)),
      sourceLastModified: latestDate(lastModified),
    };
  });
