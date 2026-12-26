import prisma from '@/adapters/prisma/index';
import { fetchOpenDataCsv, fetchPlatformCsvUrls } from '@/adapters/openData/client';
import { parseAnnualOccupationSalary, parseOccupationSalaryHistory } from '@/domains/annualOccupationSalary/parser';
import { readHistoryCsv } from '@/shared/historyFile';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 勞動部職類別薪資調查，一個行業大類一個資料集，每年換檔、只留最新一年。網址每年會換，從平臺的登記讀。
const DATASETS = [6648, ...Array.from({ length: 16 }, (_, i) => 41685 + i)];
export const EXPORT_DATASET = 'v_annual_salaries_by_occupation'; // = export view 名

export const ingestAnnualOccupationSalary = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const latest = [];
    for (const id of DATASETS) {
      const [url, ...more] = await fetchPlatformCsvUrls(id);
      if (!url || more.length > 0) throw new Error(`職類別薪資 ${id} 登記了 ${more.length + 1} 個 CSV（預期 1），登記的方式可能已變更。`);
      latest.push(...parseAnnualOccupationSalary((await fetchOpenDataCsv(url)).content));
    }
    // 歷史不會變，資料庫裡已經齊了就不再寫
    const history = parseOccupationSalaryHistory(await readHistoryCsv('occupation-salaries'));
    const stored = await prisma.annualSalaryByOccupation.count({ where: { OR: [{ year: { lt: 2025 } }, { year: 2025, standardIndustryCode: 'total' }] } });
    return {
      tables: [{ model: 'AnnualSalaryByOccupation', keys: ['year', 'standardIndustryCode', 'occupationName'], rows: stored < history.length ? [...latest, ...history] : latest }],
      dates: latest.map((p) => monthStart(p.year, 7)),
      sourceLastModified: null,
    };
  });
