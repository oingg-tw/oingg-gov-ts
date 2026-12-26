import { describe, it, expect } from 'vitest';
import { parseAnnualOccupationSalary, parseOccupationSalaryHistory } from '@/domains/annualOccupationSalary/parser';
import { parseAnnualStartingSalary } from '@/domains/annualStartingSalary/parser';
import { parseCreditCardIssuerTerms, parseRateTiers } from '@/domains/creditCardIssuerTerm/parser';
import { contractKey, parseHomeContractPrices, parseHomeContracts } from '@/domains/homeContract/parser';
import { parseBankAssetQualityHistory, parseMonthlyBankAssetQuality } from '@/domains/monthlyBankAssetQuality/parser';
import { parseMonthlyCreditCardIssuerStatistic } from '@/domains/monthlyCreditCardIssuerStatistic/parser';
import { parseMonthlyDomesticBankOverdueLoan } from '@/domains/monthlyDomesticBankOverdueLoan/parser';
import { parseMonthlySalary } from '@/domains/monthlySalary/parser';
import { parseQuarterlyDepositLoanRate } from '@/domains/quarterlyDepositLoanRate/parser';
import { bankShortName } from '@/shared/bankNames';
import { readHistoryCsv } from '@/shared/historyFile';

// 樣本是 2026-12-26 各來源檔案裡的真實資料列。

describe('parseMonthlySalary', () => {
  const NAMES = ['工業及服務業_', '男性', '女性', '工業', '礦業及土石採取業', '製造業', '電力及燃氣供應業', '用水供應及污染整治業', '營建工程業', '服務業', '批發及零售業', '運輸及倉儲業', '住宿及餐飲業', '出版影音及資通訊業', '金融及保險業', '不動產業', '專業科學及技術服務業', '支援服務業', '教育業', '醫療保健及社會工作服務業', '藝術_娛樂及休閒服務業', '其他服務業'];
  const xml = (root: string, months: Record<string, string>, names = NAMES) =>
    Object.entries(months)
      .map(([period, value]) => `<${root}><年月別_Year_and_month>${period}</年月別_Year_and_month>${names.map((n) => `<${n}_Some_name_金額_新臺幣元>${value}</${n}_Some_name_金額_新臺幣元>`).join('')}</${root}>`)
      .join('');
  const total = (months: Record<string, string>, names?: string[]) => xml('每人每月總薪資', months, names);
  const regular = (months: Record<string, string>) => xml('每人每月經常性薪資', months);

  it('pairs both files by month, skips the annual averages and keeps the revision status', () => {
    const points = parseMonthlySalary(total({ '2026Ⓟ': '1', 198001: '-', '202609Ⓡ': '60000', '202610Ⓟ': '58000' }), regular({ '2026Ⓟ': '1', 198001: '7000', '202609Ⓡ': '48000', '202610Ⓟ': '48100' }));
    expect(points).toHaveLength(3 * 22);
    expect(points[0]).toEqual({ year: 1980, month: 1, groupType: 'total', groupName: '工業及服務業', averageRegularSalaryNtd: 7000, averageTotalSalaryNtd: null, releaseStatus: null });
    expect(points.find((p) => p.month === 9 && p.groupName === '藝術、娛樂及休閒服務業')).toMatchObject({ groupType: 'standard_industry', averageTotalSalaryNtd: 60000, releaseStatus: 'revised' });
    expect(points.at(-1)).toMatchObject({ month: 10, releaseStatus: 'preliminary' });
  });

  it('throws when an industry disappears or the files cover different months', () => {
    expect(() => parseMonthlySalary(total({ 198001: '1' }, NAMES.slice(1)), regular({ 198001: '1' }))).toThrow('有 21 個分類');
    expect(() => parseMonthlySalary(total({ 198001: '1' }), regular({ 198002: '1' }))).toThrow('對不起來');
    expect(() => parseMonthlySalary(total({ '1980-01': '1' }), regular({ '1980-01': '1' }))).toThrow('看不懂的月份');
  });
});

describe('occupation and starting salaries', () => {
  it('names the industry of the open data and turns 萬元 into NTD', () => {
    const csv = '序號,年度,職類別,行業別,7月底受僱員工人數,7月經常性薪資（金額元）,113年1月至113年12月全年薪資所得（金額萬元）\n1,2025,主管及監督人員,K000000000,51394,122423,240.7\n2,2025,測試人員,K000000000,-,31000,---\n3,2025,沒有的職業,K000000000,-,---,-\n';
    const [first, second, ...none] = parseAnnualOccupationSalary(csv);
    expect(none).toEqual([]);
    expect(first).toEqual({ year: 2025, standardIndustryCode: 'K000000000', standardIndustryName: '金融及保險業', occupationName: '主管及監督人員', employeeCount: 51394, averageRegularSalaryNtd: 122423, averageMonthlyTotalSalaryNtd: null, priorYearAverageAnnualSalaryNtd: 2_407_000 });
    expect(second).toMatchObject({ employeeCount: null, averageRegularSalaryNtd: 31000, priorYearAverageAnnualSalaryNtd: null });
    expect(() => parseAnnualOccupationSalary(csv.replace('K000000000,51394', 'X999,51394'))).toThrow('看不懂');
  });

  it('reads the whole occupation history, one row per year, industry and occupation', async () => {
    const points = parseOccupationSalaryHistory(await readHistoryCsv('occupation-salaries'));
    expect(points).toHaveLength(33_171);
    expect(new Set(points.map((p) => [p.year, p.standardIndustryCode, p.occupationName].join('|'))).size).toBe(points.length);
    expect(new Set(points.map((p) => p.year)).size).toBe(22); // 2003～2025，來源沒有 2007
  });

  it('merges the averages with the percentiles, which cover fewer groups', () => {
    const average = '"年度","教育程度別","特性別","占該教育程度別初任人員人數結構比（%）","薪資平均數（千元）"\n114,"全體","全體",100,39\n114,"大學","任職行業_製造業",17.2,41\n';
    const percentile = '"年度","教育程度別","特性別","薪資D1（千元）","薪資Q1（千元）","薪資中位數（千元）","薪資Q3（千元）","薪資D9（千元）"\n114,"全體","全體",29,30,36,43,57\n';
    expect(parseAnnualStartingSalary(average, percentile)).toEqual([
      { year: 2025, educationLevel: '全體', groupType: 'total', groupName: '全體', sharePct: 100, averageSalaryNtd: 39000, p10SalaryNtd: 29000, p25SalaryNtd: 30000, medianSalaryNtd: 36000, p75SalaryNtd: 43000, p90SalaryNtd: 57000 },
      { year: 2025, educationLevel: '大學', groupType: 'standard_industry', groupName: '製造業', sharePct: 17.2, averageSalaryNtd: 41000, p10SalaryNtd: null, p25SalaryNtd: null, medianSalaryNtd: null, p75SalaryNtd: null, p90SalaryNtd: null },
    ]);
  });
});

describe('home contracts', () => {
  const UNIT = '[新台幣萬元/坪]';
  const deciles = [10, 20, 30, 40, 50, 60, 70, 80, 90].map((p) => `第${p}分位${UNIT}`).join(',');

  it('puts county and building-type percentiles in one list', () => {
    const points = parseHomeContractPrices(
      `買賣契約年季,擔保品所在地,${deciles},個數,平均數\n2026Q3,台中市,17.56,21.455,24.39,26.845,29.03,31.255,33.89,37.755,43.88,935,30.0901\n`,
      `買賣契約年季,擔保品所在地,建物類別,${deciles},個數,平均數\n2026Q3,台中市,公寓,13.21,15.7,17.13,19.26,20.51,22.17,25.41,26.24,32.2,53,21.365\n`
    );
    expect(points).toMatchObject([
      { year: 2026, quarter: 3, countyName: '臺中市', buildingType: 'total', p20PricePerPing: 214550, medianPricePerPing: 290300, averagePricePerPing: 300901, contractCount: 935 },
      { buildingType: 'apartment', medianPricePerPing: 205100, contractCount: 53 },
    ]);
  });

  it('numbers identical contracts and reads every band', () => {
    const header = `擔保品所在地,鄉鎮市區名稱,買賣契約年季,建物類別,契約單價${UNIT},建坪[坪],屋齡[年],含車位價格\n`;
    const contracts = parseHomeContracts(`${header}台中市,大安區,2023Q1,透天厝,18.82,41~45,屋齡0年至10年,無\n台中市,大安區,2023Q1,透天厝,18.82,41~45,屋齡0年至10年,無\n台北市,大安區,2023Q1,套房,90,10以下,屋齡40年以上,有\n台北市,大安區,2023Q1,電梯大廈,90,100以上,屋齡30年至40年,有\n`);
    expect(contracts[1]).toMatchObject({ pricePerPing: 188200, floorAreaFromPing: 41, floorAreaToPing: 45, buildingAgeFromYears: 0, buildingAgeToYears: 10, includesParking: false, duplicateOrdinal: 2 });
    expect(contracts[2]).toMatchObject({ floorAreaFromPing: null, floorAreaToPing: 10, buildingAgeFromYears: 40, buildingAgeToYears: null, includesParking: true, duplicateOrdinal: 1 });
    expect(contracts[3]).toMatchObject({ floorAreaFromPing: 100, floorAreaToPing: null });
    expect(new Set(contracts.map(contractKey)).size).toBe(4);
    expect(() => parseHomeContracts(`${header}台中市,大安區,2023Q1,透天厝,18.82,約40,屋齡0年至10年,無\n`)).toThrow('看不懂的建坪');
  });
});

describe('central bank banking figures', () => {
  it('reads deposit and loan rates of each institution type', () => {
    const names = ['本國銀行', '外國銀行在台分行', '信用合作社', '農漁會信用部', '信託投資公司'];
    const header = ['期間', ...names.flatMap((n) => [`${n}-存款`, `${n}-放款`])].join(',');
    const points = parseQuarterlyDepositLoanRate(`${header}\n1997Q1,5.43,8.25,4.74,9.43,5.76,9.33,5.35,9.26,6.71,9.34\n2026Q3,1.1,2.4,1.2,2.5,1.0,2.6,0.9,2.7,-,-\n`);
    expect(points).toHaveLength(10);
    expect(points[0]).toEqual({ year: 1997, quarter: 1, institutionType: 'domestic_bank', averageDepositRatePct: 5.43, averageLoanRatePct: 8.25 });
    expect(points[9]).toEqual({ year: 2026, quarter: 3, institutionType: 'trust_investment_company', averageDepositRatePct: null, averageLoanRatePct: null });
  });

  it('reads the overdue loan ratio of all domestic banks', () => {
    const header = '民國年月,逾期放款餘額(金額百萬元(新台幣)),放款總餘額(金額百萬元(新台幣)),逾放比率(%),備抵呆帳餘額(金額百萬元(新台幣)),逾期放款覆蓋率(%)';
    expect(parseMonthlyDomesticBankOverdueLoan(`${header}\n10501,64372,25700839,0.25,338718,526.19\n`)).toEqual([
      { year: 2016, month: 1, nonPerformingLoanMillionNtd: 64372, totalLoanMillionNtd: 25700839, nonPerformingLoanRatioPct: 0.25, loanLossAllowanceMillionNtd: 338718, allowanceCoverageRatioPct: 526.19 },
    ]);
  });
});

describe('asset quality of each bank', () => {
  const HEADER = '銀行別,存款,稅前盈餘,放款總額,逾期放款總額,貼現及放款提列之備抵呆帳,淨值,逾放比率(%),備抵呆帳/逾期放款(%)';

  it('takes the month from the last row and leaves the coverage empty without overdue loans', () => {
    const points = parseMonthlyBankAssetQuality(`${HEADER}\n樂天國際商業銀行,49154,-591,39795,7,422,9456,0.02,6375.55\n測試商業銀行,1,2,3,0,5,6,0,0\n單位:新臺幣百萬元，%,資料月份：115年10月,,,,,,,\n`);
    expect(points).toEqual([
      { year: 2026, month: 10, bankName: '樂天銀行', depositMillionNtd: 49154, cumulativePretaxIncomeMillionNtd: -591, totalLoanMillionNtd: 39795, nonPerformingLoanMillionNtd: 7, loanLossAllowanceMillionNtd: 422, netWorthMillionNtd: 9456, nonPerformingLoanRatioPct: 0.02, allowanceCoverageRatioPct: 6375.55 },
      expect.objectContaining({ bankName: '測試銀行', nonPerformingLoanMillionNtd: 0, allowanceCoverageRatioPct: null }),
    ]);
    expect(() => parseMonthlyBankAssetQuality(`${HEADER}\n樂天國際商業銀行,49154,-591,39795,7,422,9456,0.02,6375.55\n`)).toThrow('資料月份');
  });

  it('reads the whole history without losing a bank to the short names', async () => {
    const points = parseBankAssetQualityHistory(await readHistoryCsv('bank-asset-quality'));
    const months = new Set(points.map((p) => p.year * 12 + p.month));
    expect(points).toHaveLength(9_800);
    expect(months.size).toBe((2026 - 2005) * 12 + 3); // 2005-07～2026-09，沒有缺月
    expect(new Set(points.map((p) => `${p.year}-${p.month} ${p.bankName}`)).size).toBe(points.length);
  });

  it('writes the same bank the same way across sources', () => {
    expect(['臺灣土地銀行', '土地銀行', '臺中商業銀行', '台中商業銀行股份有限公司', '滙豐（台灣）商業銀行', '中國國際商業銀行', '中國信託商業銀行', '台北國際商業銀行', '台北富邦商業銀行'].map(bankShortName)).toEqual([
      '臺灣土地銀行', '臺灣土地銀行', '台中銀行', '台中銀行', '滙豐(台灣)銀行', '中國國際商業銀行', '中國信託銀行', '台北國際商業銀行', '台北富邦銀行',
    ]);
  });
});

describe('credit card issuers', () => {
  const HEADER =
    '年,月-期底,機構類型名稱,機構名稱,流通卡數-張,有效卡數-張,本月發卡數-張,本月停卡數-張,循環信用餘額-新臺幣百萬元,本月簽帳金額-新臺幣百萬元,本月預借現金金額-新臺幣百萬元,逾期帳款比率-%,備抵呆帳提足率-%,本月轉銷呆帳金額-新臺幣百萬元,循環信用利息收入-新臺幣百萬元,簽帳手續費收入-新臺幣百萬元,預借現金手續費-新臺幣百萬元,收單特約商店家數-家';
  const MERGED = '112112,0605,本國銀行信用卡公司,臺灣銀行#香港商台灣環滙亞太信用卡,2498360,1224710,21210,9900,1610,16020,0,  0.05  0.00, 2020.57    0.00,10,10,230,0,20277213';

  it('splits the rows where the source ran two issuers together', () => {
    const [bank, company] = parseMonthlyCreditCardIssuerStatistic(`${HEADER}\n${MERGED}\n`);
    expect(bank).toMatchObject({ year: 2023, month: 6, issuerName: '臺灣銀行', issuerType: 'domestic_bank', cardsInCirculation: 249836, activeCards: 122471, spendingMillionNtd: 1602, cashAdvanceMillionNtd: 0, overdueRatioPct: 0.05, allowanceAdequacyRatioPct: 2020.57, merchantCount: null });
    expect(company).toMatchObject({ year: 2023, month: 5, issuerName: '香港商台灣環滙亞太信用卡', issuerType: 'card_company', cardsInCirculation: 0, overdueRatioPct: 0, merchantCount: null });
    expect(() => parseMonthlyCreditCardIssuerStatistic(`${HEADER}\n${MERGED.replace('2498360', '2498367')}\n`)).toThrow('拆不開');
  });

  it('keeps one copy of an identical row and throws on a conflicting one', () => {
    const row = '104,02,本國銀行,大眾商業銀行,10,9,8,7,6,5,4,0.3,200,2,1,1,1,55';
    expect(parseMonthlyCreditCardIssuerStatistic(`${HEADER}\n${row}\n${row}\n`)).toHaveLength(1);
    expect(() => parseMonthlyCreditCardIssuerStatistic(`${HEADER}\n${row}\n${row.replace(',55', ',56')}\n`)).toThrow('內容不同');
  });

  const date = new Date('2025-07-21');
  it('reads the rate tiers, whatever spacing the bank used, and marks the promotional ones', () => {
    const tiers = parseRateTiers('基準日：114/6/30\n6.25% ( 50,372、14.56%)\n7.50% (  4,343、 1. 26%)\n9.5%~15.00%（134,089戶、占比84.18%）\n平均數：10.92%\n【註】以上資訊包含專案利率：6.25%、7.5%', '凱基銀行', date);
    expect(tiers.map((t) => [t.tierOrdinal, t.ratePlan, t.rateFromPct, t.rateToPct, t.accountCount, t.accountSharePct])).toEqual([
      [1, 'promotional', 6.25, 6.25, 50372, 14.56],
      [2, 'promotional', 7.5, 7.5, 4343, 1.26],
      [3, 'standard', 9.5, 15, 134089, 84.18],
    ]);
    expect(() => parseRateTiers('6.25%(10戶、50%)\n7.5%左右，10戶，50%', '測試銀行', date)).toThrow('有沒讀到的級別');
  });

  it('numbers business card tiers on their own', () => {
    const tiers = parseRateTiers('一般卡\n8.63% (361,914戶 、 100%)\n商務卡\n8.63% (106戶、40%)\n15.00% (117戶、60%)', '彰化銀行', date);
    expect(tiers.map((t) => [t.cardType, t.tierOrdinal])).toEqual([['general', 1], ['business', 1], ['business', 2]]);
  });

  it('joins the four files by issuer and refuses an issuer it cannot place', () => {
    const files = {
      rate: '序號,銀行名稱,差別利率級數,循環信用利率及差別利率計價方式 (戶數、分布比例),定期檢視頻率,資料年月日\n1,台中商業銀行,1,"15.00%(10戶、100%)\n平均數：15%\n中位數：15.00%\n眾　數：15.00%",3 個月,1140721\n',
      // 來源的欄名比內容多一欄（「得計入循環信用本金之帳款」），內容從第三欄起都往左一格
      fee: `序號,發卡機構名稱,得計入循環信用本金之帳款,各筆帳款起息日,補印帳單手續費,支票付款退票手續費,清(代)償證明手續費,國外交易結匯手續費,掛失手續費,預借現金手續費 ,調閱簽帳單費用,違約金(逾期處理費),溢繳款退還手續費,服務電話,申訴電話,二十四小時掛失電話,總行地址,網址,資料更新年,資料更新月,資料更新日\n1,臺中商業銀行,入帳日,補印,退票,清償,國外1.5%,掛失200,預借3.5%,調閱,違約300,溢繳30,電話,電話,電話,電話,地址,網址,114,07,21\n`,
      annualFee: '序號,發卡機構,年費收取方式（單位：新臺幣元）\n1,台中商業銀行,免年費\n',
      installment: '序號,發卡機構,分期償還預借現金收費標準,分期償還代墊消費帳款收費標準,分期償還代墊帳單帳款收費標準,資料年月日\n',
    };
    const { terms, tiers } = parseCreditCardIssuerTerms(files);
    expect(tiers).toHaveLength(1);
    expect(terms).toEqual([
      {
        dataDate: date, issuerName: '台中銀行', averageRevolvingRatePct: 15, medianRevolvingRatePct: 15, modeRevolvingRatePct: 15, rateReviewFrequency: '3 個月',
        annualFeeTerms: '免年費', interestStartTerms: '入帳日', cashAdvanceFeeTerms: '預借3.5%', foreignTransactionFeeTerms: '國外1.5%', latePaymentPenaltyTerms: '違約300', lostCardFeeTerms: '掛失200', overpaymentRefundFeeTerms: '溢繳30',
        cashAdvanceInstallmentTerms: null, purchaseInstallmentTerms: null, statementInstallmentTerms: null,
      },
    ]);
    expect(() => parseCreditCardIssuerTerms({ ...files, installment: `${files.installment}1,沒看過銀行,甲,乙,丙,1140721\n` })).toThrow('沒看過銀行 不在循環利率的檔裡');
  });
});
