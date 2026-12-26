import { describe, expect, it } from 'vitest';
import { assertRecent, parseLifeInsurerOverview, parseQuarterlyInsurerFinancial } from '@/domains/insurerFinancial/parser';
import { parseMonthlyFundExpense } from '@/domains/monthlyFundExpense/parser';
import {
  parseAnnualLoanDelinquency,
  parseConstructionLoanByRegion,
  parseCreditCardRateDistribution,
  parseLoanBalanceByAge,
  parsePersonalLoanDistribution,
} from '@/domains/monthlyLoanBalance/parser';

// 都是 2026-12-26 真實檔案的列型
describe('聯徵中心貸款餘額', () => {
  it('車貸的年齡分段跟信貸一樣，金額是餘額', () => {
    const csv = '"年","月","年齡","個人車貸總人數","個人車貸總金額[仟元]","個人車貸平均利率[%]"\n2012,01,"01. <-30歲",41244,13081487,8.09977';
    expect(parseLoanBalanceByAge(csv, 'auto_loan')).toEqual([
      { year: 2012, month: 1, loanType: 'auto_loan', ageGroup: 'age_30_under', borrowerCount: 41244, balanceThousandNtd: 13081487, averageRatePercent: 8.09977 },
    ]);
  });

  it('百分位數沒有由小到大就丟錯', () => {
    const header = '年,月,新增個人房貸總人數,新增個人房貸總金額[仟元],新增個人房貸平均金額[仟元],新增個人房貸金額第25百分位數[仟元],新增個人房貸金額第50百分位數[仟元],新增個人房貸金額第75百分位數[仟元]';
    expect(parsePersonalLoanDistribution(`${header}\n2012,01,17347,83855121,4833.98,1740.0,3200.0,5760`, 'mortgage', 'new')[0]).toMatchObject({ loanBasis: 'new', medianAmountThousandNtd: 3200 });
    expect(() => parsePersonalLoanDistribution(`${header}\n2012,01,17347,83855121,4833.98,3200,1740,5760`, 'mortgage', 'new')).toThrow('由小到大');
    expect(() => parsePersonalLoanDistribution(`${header}\n2024,01,17347,83855121,4833.98,1740,3200,5760`, 'mortgage', 'new')).toThrow('不是從 2012-01 開始');
  });

  it('建築貸款把餘額和新增對成一列，「其他」沒有縣市代碼', () => {
    const balance = '年,月,地區別,貸款餘額[仟元]\n2021,01,台北市,423842466\n2021,01,其他,5';
    const added = '年,月,地區別,新增貸款餘額[仟元]\n2021,01,台北市,47543590\n2021,01,其他,3';
    expect(parseConstructionLoanByRegion(balance, added).map((p) => [p.countyCode, p.balanceThousandNtd, p.newLoanAmountThousandNtd])).toEqual([['A', 423842466, 47543590], [null, 5, 3]]);
    expect(() => parseConstructionLoanByRegion(balance, added.replace('其他', '花蓮縣'))).toThrow('沒有這一列');
  });

  it('信用卡利率各級距要加到 100%', () => {
    const header = '年,月,0-2[%],2-4[%],4-6[%],6-8[%],8-10[%],10-12[%],12-14[%],14以上[%]';
    const points = parseCreditCardRateDistribution(`${header}\n2016,01,0.26,1.5,5.65,33.01,14.34,16.01,9.96,19.27`);
    expect(points.at(-1)).toEqual({ year: 2016, month: 1, rateFromPercent: 14, rateToPercent: null, sharePercent: 19.27 });
    expect(() => parseCreditCardRateDistribution(`${header}\n2016,01,0.26,1.5,5.65,33.01,14.34,16.01,9.96,9.27`)).toThrow('不是 100%');
  });

  it('逾放比換成 %，餘額 0 的是 null', () => {
    const header = '年,月,性別,年齡,授信類別,人數,額度,件數,平均每筆額度,餘額,逾期放款比率';
    const points = parseAnnualLoanDelinquency(`${header}\n2021,12,1,20-45,1.房貸(含修繕),488014,3180538,518153,6.13822172215542,2669652,4.51166048949831E-04\n2021,12,2,20以下,3.現金卡,0,0,0,-,0,-`);
    expect(points[0]).toMatchObject({ sex: 'male', ageGroup: 'age_20_45', loanType: 'mortgage', accountCount: 518153, balanceMillionNtd: 2669652, overdueRatioPercent: 0.045117 });
    expect(points[1]!.overdueRatioPercent).toBeNull();
  });
});

describe('基金費用', () => {
  it('金額和比率一一對上', () => {
    const header =
      '年月,類型代號,基金統編,基金代號,會員代號,公司名稱,基金名稱,月手續費,月手續費_比率,月交易稅,月交易稅_比率,月經理費,月經理費_比率,月保管費,月保管費_比率,月保證費,月保證費_比率,月其他費用,月其他費用_比率,合計,合計_比率';
    expect(parseMonthlyFundExpense(`${header}\n202611,AA1,00965469,DDO01,A0001,兆豐投信,兆豐第一基金,33987,0.01744,55764,0.02861,240274,0.12329,24027,0.01233,0,0.00000,9030,0.00463,363082,0.18631`)[0]).toMatchObject({
      year: 2026,
      month: 11,
      fundTaxId: '00965469',
      brokerageFeeNtd: 33987,
      managementFeePercent: 0.12329,
      totalExpenseNtd: 363082,
      totalExpensePercent: 0.18631,
    });
  });
});

describe('保險公司', () => {
  const row = { OccurSeason: '115年度第3季', INSURER_Name: '國泰人壽保險股份有限公司', AMOUNT1: '9163557710.00', AMOUNT2: '8193655576.00', AMOUNT3: '969902134.00', ActualCapital: '63515274.00', AMOUNT4: '', AMOUNT5: '', AMOUNT6: '', AMOUNT7: '0.15', AMOUNT8: '995' };

  it('空白的損益存 null，資產不等於負債加權益就丟錯', () => {
    expect(parseQuarterlyInsurerFinancial(JSON.stringify([row]))[0]).toMatchObject({ year: 2026, quarter: 3, equityThousandNtd: 969902134, netIncomeThousandNtd: null, allowanceCoverageRatioPercent: 995 });
    expect(() => parseQuarterlyInsurerFinancial(JSON.stringify([{ ...row, AMOUNT3: '1' }]))).toThrow('資產不等於負債加權益');
    expect(() => parseQuarterlyInsurerFinancial(JSON.stringify([{ ...row, AMOUNT9: '1' }]))).toThrow('欄位跟預期不符');
  });

  it('最新一季過了八個月還沒換檔就丟錯', () => {
    const points = parseQuarterlyInsurerFinancial(JSON.stringify([row]));
    expect(() => assertRecent(points, new Date('2027-05-31'))).not.toThrow();
    expect(() => assertRecent(points, new Date('2027-06-01'))).toThrow('2026 Q3');
  });

  it('壽險業務概況沒有產險才有的欄位', () => {
    const json = JSON.stringify([{ OccurSeason: '114年度', INSURER_Name: '國泰人壽保險股份有限公司', AMOUNT0: '19.79', AMOUNT1: '519230345101', AMOUNT2: '587917566347', AMOUNT3: '670682.00', AMOUNT4: '876342.00', AMOUNT5: '421436.00', AMOUNT6: '23798.00' }]);
    expect(parseLifeInsurerOverview(json)[0]).toMatchObject({ year: 2025, insuranceType: 'life', marketSharePercent: 19.79, premiumIncomeNtd: 519230345101, retainedPremiumNtd: null, averageInforcePolicyPremiumNtd: 23798 });
  });
});
