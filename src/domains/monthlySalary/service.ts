import { fetchDgbasXml } from '@/adapters/dgbas/client';
import { parseMonthlySalary } from '@/domains/monthlySalary/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 主計總處受僱員工薪資調查：總薪資 data.gov.tw/dataset/9634、經常性薪資 9663，每月公布兩個月前的，每次都是 1980 年起整段。
const FILES = 'https://ws.dgbas.gov.tw/001/Upload/461/relfile/11525/230037';
export const EXPORT_DATASET = 'v_monthly_salaries_by_industry'; // = export view 名

export const ingestMonthlySalary = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const rows = parseMonthlySalary(await fetchDgbasXml(`${FILES}/mp05001.xml`), await fetchDgbasXml(`${FILES}/mp05002.xml`));
    return {
      tables: [{ model: 'MonthlySalaryByIndustry', keys: ['year', 'month', 'groupType', 'groupName'], rows }],
      dates: rows.map((p) => monthStart(p.year, p.month)),
      sourceLastModified: null,
    };
  });
