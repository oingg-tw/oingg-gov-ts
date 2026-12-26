import { fetchOpenDataCsv, fetchPlatformCsvUrls } from '@/adapters/openData/client';
import {
  parseLaborInsuranceSalaryGrade,
  parseLaborPensionClaim,
  parseLaborPensionContributionGrade,
  parseLaborPensionGuaranteedReturn,
  parseLaborPensionWage,
  parseNationalPensionFundReturn,
  parseNationalPensionPremium,
  parseNationalPensionSupplement,
} from '@/domains/pension/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 勞動部在 data.gov.tw 登記的 CSV：勞保投保薪資分級 45940、勞退提繳分級 13335、國民年金保費 36841 和加計金額 164025、
// 勞退最低保證收益率 6058、國保基金經營概況 31705（只有最近約 13 個月）、勞退核發金額級距 34059（只有最近一年）、勞退平均提繳工資 46103（一年一個檔）。
const FILES = 'https://apiservice.mol.gov.tw/OdService/download';
const WAGE_DATASET_ID = 46103;
// = export view 名；其他七個 view 同一次匯入寫，沒有自己的紀錄。選它是因為每個月都有新資料，看得出有沒有更新。
export const EXPORT_DATASET = 'v_monthly_national_pension_fund_returns';

const load = async (file: string): Promise<string> => (await fetchOpenDataCsv(`${FILES}/${file}`)).content;

export const ingestPension = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const fundReturns = parseNationalPensionFundReturn(await load('A17030000J-000045-ha1'));
    const wages = [];
    for (const url of await fetchPlatformCsvUrls(WAGE_DATASET_ID)) wages.push(...parseLaborPensionWage((await fetchOpenDataCsv(url)).content));
    return {
      tables: [
        { model: 'MonthlyNationalPensionFundReturn', keys: ['year', 'month'], rows: fundReturns },
        { model: 'LaborInsuranceSalaryGrade', keys: ['effectiveFrom', 'grade'], rows: parseLaborInsuranceSalaryGrade(await load('A17000000J-030160-Bdr')) },
        { model: 'LaborPensionContributionGrade', keys: ['effectiveFrom', 'grade'], rows: parseLaborPensionContributionGrade(await load('A17010000J-000029-d95')) },
        { model: 'NationalPensionPremium', keys: ['effectiveFrom'], rows: parseNationalPensionPremium(await load('A17010000J-000125-9cx')) },
        { model: 'NationalPensionSupplement', keys: ['effectiveFrom'], rows: parseNationalPensionSupplement(await load('A17000000J-030520-kxK')) },
        { model: 'MonthlyLaborPensionGuaranteedReturn', keys: ['year', 'month'], rows: parseLaborPensionGuaranteedReturn(await load('A17000000J-000005-g1i')) },
        { model: 'AnnualLaborPensionClaim', keys: ['year', 'amountFromNtd'], rows: parseLaborPensionClaim(await load('A17010000J-000123-V0P')) },
        { model: 'AnnualLaborPensionWage', keys: ['year', 'ageGroup'], rows: wages },
      ],
      dates: fundReturns.map((p) => monthStart(p.year, p.month)),
      sourceLastModified: null,
    };
  });
