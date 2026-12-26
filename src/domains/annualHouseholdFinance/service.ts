import { fetchOpenDataCsv, fetchPlatformCsvUrls } from '@/adapters/openData/client';
import { parseHouseholdFinance, parseHouseholdSpendingShare, type HouseholdGroupType } from '@/domains/annualHouseholdFinance/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 主計總處「家庭收支調查」在 data.gov.tw 登記的 CSV，每個檔都是整段歷史，每年 8、9 月公布前一年。
// 檔案網址每年換一個資料夾，所以每次從平臺的登記讀，不寫死。
const DATASETS: Record<HouseholdGroupType, { disposableIncome: number; consumption: number; nonConsumption: number; savings: number }> = {
  family_type: { disposableIncome: 45126, consumption: 76265, nonConsumption: 79207, savings: 54823 },
  income_quintile: { disposableIncome: 91925, consumption: 98834, nonConsumption: 98835, savings: 93950 },
};
const SPENDING_SHARE_DATASET = 6588;
export const EXPORT_DATASET = 'v_annual_household_finances'; // = export view 名；v_annual_household_spending_shares 同一次匯入寫

const load = async (datasetId: number): Promise<string> => {
  const [url, ...more] = await fetchPlatformCsvUrls(datasetId);
  if (!url || more.length > 0) throw new Error(`家庭收支調查 ${datasetId} 登記了 ${more.length + 1} 個 CSV（預期 1），登記的方式可能已變更。`);
  return (await fetchOpenDataCsv(url)).content;
};

export const ingestAnnualHouseholdFinance = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const rows = [];
    for (const groupType of ['family_type', 'income_quintile'] as const) {
      const ids = DATASETS[groupType];
      const files = { disposableIncome: await load(ids.disposableIncome), consumption: await load(ids.consumption), nonConsumption: await load(ids.nonConsumption), savings: await load(ids.savings) };
      rows.push(...parseHouseholdFinance(files, groupType));
    }
    return {
      tables: [
        { model: 'AnnualHouseholdFinance', keys: ['year', 'groupType', 'groupKey'], rows },
        { model: 'AnnualHouseholdSpendingShare', keys: ['year', 'spendingCategory'], rows: parseHouseholdSpendingShare(await load(SPENDING_SHARE_DATASET)) },
      ],
      dates: rows.map((p) => monthStart(p.year, 12)),
      sourceLastModified: null,
    };
  });
