import { parseSourceNumber } from '@/shared/parseSourceValue';

export interface QuarterlyInsurerFinancialPoint {
  year: number; // 西元年
  quarter: number; // 1-4
  insurerName: string;
  totalAssetsThousandNtd: number;
  totalLiabilitiesThousandNtd: number;
  equityThousandNtd: number;
  paidInCapitalThousandNtd: number;
  operatingRevenueThousandNtd: number | null;
  netIncomeThousandNtd: number | null;
  epsNtd: number | null;
  overdueLoanRatioPercent: number;
  allowanceCoverageRatioPercent: number | null;
}

export interface AnnualInsurerBusinessOverviewPoint {
  year: number;
  insurerName: string;
  insuranceType: 'life' | 'non_life';
  marketSharePercent: number;
  premiumIncomeNtd: number;
  claimsPaidNtd: number;
  retainedPremiumNtd: number | null; // 這三欄只有產險
  retainedClaimsNtd: number | null;
  reinsurancePremiumNtd: number | null;
  averageNewPolicyInsuredAmountNtd: number | null; // 這四欄只有壽險
  averageInforcePolicyInsuredAmountNtd: number | null;
  averageNewPolicyPremiumNtd: number | null;
  averageInforcePolicyPremiumNtd: number | null;
}

const readRows = (json: string, fields: string[], name: string) => {
  const rows = JSON.parse(json) as Record<string, string>[];
  if (Object.keys(rows[0] ?? {}).join(',') !== fields.join(',')) throw new Error(`保險業公開資訊觀測站${name}的欄位跟預期不符，格式可能已變更。`);
  return rows.map((row) => {
    const label = `${name} ${row.OccurSeason} ${row.INSURER_Name}`;
    const [, rocYear, quarter] = /^(\d{2,3})年度(?:第([1-4])季)?$/.exec(row.OccurSeason ?? '') ?? [];
    if (!rocYear || !row.INSURER_Name) throw new Error(`${label}：期別或公司名稱看不懂，來源格式可能已變更。`);
    return {
      year: Number(rocYear) + 1911,
      quarter: quarter ? Number(quarter) : null,
      insurerName: row.INSURER_Name.trim(),
      label,
      n: (field: string) => parseSourceNumber(row[field], [], `${label} ${field}`)!,
      optional: (field: string) => parseSourceNumber(row[field], [''], `${label} ${field}`),
    };
  });
};

const FINANCIAL_FIELDS = ['OccurSeason', 'INSURER_Name', 'AMOUNT1', 'AMOUNT2', 'AMOUNT3', 'ActualCapital', 'AMOUNT4', 'AMOUNT5', 'AMOUNT6', 'AMOUNT7', 'AMOUNT8'];
const LIFE_FIELDS = ['OccurSeason', 'INSURER_Name', 'AMOUNT0', 'AMOUNT1', 'AMOUNT2', 'AMOUNT3', 'AMOUNT4', 'AMOUNT5', 'AMOUNT6'];
const NON_LIFE_FIELDS = ['OccurSeason', 'INSURER_Name', 'MarketShare', 'Premium', 'Income', 'Payment', 'Amount1', 'Rpayment'];

// 欄名只寫 AMOUNT1…，意思照 data.gov.tw 的資料集描述，2026-12-26 用國泰人壽、富邦產險核對過大小。每家公司只有最新一期，
// 已經結束營業的公司停在它的最後一期。實收資本額平臺寫「元」，其實是千元（國泰人壽 63,515,274 = 635 億元）。
export const parseQuarterlyInsurerFinancial = (json: string): QuarterlyInsurerFinancialPoint[] =>
  readRows(json, FINANCIAL_FIELDS, '保險公司財務報表摘要').map(({ year, quarter, insurerName, label, n, optional }) => {
    const [assets, liabilities, equity] = [n('AMOUNT1'), n('AMOUNT2'), n('AMOUNT3')];
    if (!quarter || Math.abs(assets - liabilities - equity) > 1) throw new Error(`${label}：沒有季別，或資產不等於負債加權益，欄位可能錯位。`);
    return {
      year,
      quarter,
      insurerName,
      totalAssetsThousandNtd: assets,
      totalLiabilitiesThousandNtd: liabilities,
      equityThousandNtd: equity,
      paidInCapitalThousandNtd: n('ActualCapital'),
      operatingRevenueThousandNtd: optional('AMOUNT4'),
      netIncomeThousandNtd: optional('AMOUNT5'),
      epsNtd: optional('AMOUNT6'),
      overdueLoanRatioPercent: n('AMOUNT7'),
      allowanceCoverageRatioPercent: optional('AMOUNT8'),
    };
  });

/** 檔案是人工換的，最新一季過了八個月還沒換就當成失敗，走排程失敗的告警提醒換檔。 */
export const assertRecent = (points: QuarterlyInsurerFinancialPoint[], now: Date): void => {
  const latest = Math.max(...points.map((p) => p.year * 12 + p.quarter * 3 - 1));
  const months = now.getUTCFullYear() * 12 + now.getUTCMonth() - latest;
  if (months > 8) throw new Error(`保險公司財報最新一季是 ${Math.floor(latest / 12)} Q${Math.floor((latest % 12) / 3) + 1}，已經過了 ${months} 個月，要從台灣下載新檔（做法見 data/README.md）。`);
};

export const parseLifeInsurerOverview = (json: string): AnnualInsurerBusinessOverviewPoint[] =>
  readRows(json, LIFE_FIELDS, '壽險業務概況').map(({ year, insurerName, n }) => ({
    year,
    insurerName,
    insuranceType: 'life',
    marketSharePercent: n('AMOUNT0'),
    premiumIncomeNtd: n('AMOUNT1'),
    claimsPaidNtd: n('AMOUNT2'),
    retainedPremiumNtd: null,
    retainedClaimsNtd: null,
    reinsurancePremiumNtd: null,
    averageNewPolicyInsuredAmountNtd: n('AMOUNT3'),
    averageInforcePolicyInsuredAmountNtd: n('AMOUNT4'),
    averageNewPolicyPremiumNtd: n('AMOUNT5'),
    averageInforcePolicyPremiumNtd: n('AMOUNT6'),
  }));

export const parseNonLifeInsurerOverview = (json: string): AnnualInsurerBusinessOverviewPoint[] =>
  readRows(json, NON_LIFE_FIELDS, '產險業務概況').map(({ year, insurerName, n }) => ({
    year,
    insurerName,
    insuranceType: 'non_life',
    marketSharePercent: n('MarketShare'),
    premiumIncomeNtd: n('Premium'),
    claimsPaidNtd: n('Payment'),
    retainedPremiumNtd: n('Income'),
    retainedClaimsNtd: n('Amount1'),
    reinsurancePremiumNtd: n('Rpayment'),
    averageNewPolicyInsuredAmountNtd: null,
    averageInforcePolicyInsuredAmountNtd: null,
    averageNewPolicyPremiumNtd: null,
    averageInforcePolicyPremiumNtd: null,
  }));
