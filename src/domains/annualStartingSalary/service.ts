import { fetchOpenDataCsv, fetchPlatformCsvUrls } from '@/adapters/openData/client';
import { parseAnnualStartingSalary } from '@/domains/annualStartingSalary/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

const DATASET_ID = 6647; // 勞動部「初任人員薪資」，每年 4 月底換檔、只留最新一年
export const EXPORT_DATASET = 'v_annual_starting_salaries'; // = export view 名

export const ingestAnnualStartingSalary = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const files = [];
    for (const url of await fetchPlatformCsvUrls(DATASET_ID)) files.push((await fetchOpenDataCsv(url)).content);
    const average = files.filter((csv) => csv.includes('薪資平均數'));
    const percentile = files.filter((csv) => csv.includes('薪資中位數'));
    if (files.length !== 2 || average.length !== 1 || percentile.length !== 1) throw new Error(`初任人員薪資登記了 ${files.length} 個 CSV，不是平均、分位數各一個，登記的方式可能已變更。`);
    const rows = parseAnnualStartingSalary(average[0]!, percentile[0]!);
    return {
      tables: [{ model: 'AnnualStartingSalary', keys: ['year', 'educationLevel', 'groupType', 'groupName'], rows }],
      dates: rows.map((p) => monthStart(p.year, 12)),
      sourceLastModified: null,
    };
  });
