import prisma from '@/adapters/prisma/index';
import { fetchRisMonth } from '@/adapters/ris/client';
import { TownshipAggregator, type MonthlyTownshipPopulationPoint } from '@/domains/monthlyTownshipPopulation/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 戶政司 OpenAPI：ODRP010 各村里出生、死亡、結婚、離婚，ODRP014 各村里戶數和單一年齡人口（data.gov.tw 77140、77132）。
// 一個月約 40 MB，一次只抓得了幾個月：每次重抓最新一個月，再往前補還沒有的月份，補完就只剩最新那個月。
export const EXPORT_DATASET = 'v_monthly_township_populations'; // = export view 名
const FIRST_MONTH = 2018 * 12; // 2018-01，更早的查無資料
const MONTHS_PER_RUN = 4; // 一個月約 25 秒，排程每次最多等 180 秒

const label = (index: number): string => `${Math.floor(index / 12) - 1911}${String((index % 12) + 1).padStart(2, '0')}`; // 民國年月

const loadMonth = async (index: number): Promise<MonthlyTownshipPopulationPoint[] | null> => {
  const month = new TownshipAggregator(Math.floor(index / 12), (index % 12) + 1);
  // 先抓小的那支，還沒公布就不用下載大的
  if ((await fetchRisMonth('ODRP010', label(index), month.addVitals)) === null) return null;
  if ((await fetchRisMonth('ODRP014', label(index), month.addPopulation)) === null) throw new Error(`戶政司 ${label(index)} 有出生死亡、沒有人口資料。`);
  return month.result();
};

export const ingestMonthlyTownshipPopulation = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const now = new Date();
    const lastMonth = now.getUTCFullYear() * 12 + now.getUTCMonth() - 1;
    let latest = lastMonth;
    let rows = await loadMonth(latest);
    while (!rows && latest > lastMonth - 3) rows = await loadMonth(--latest);
    if (!rows) throw new Error(`戶政司最近四個月（到民國 ${label(lastMonth)}）都查無資料，來源可能停更。`);

    const stored = await prisma.monthlyTownshipPopulation.findMany({ distinct: ['year', 'month'], select: { year: true, month: true } });
    const have = new Set(stored.map((m) => m.year * 12 + m.month - 1));
    const missing = [];
    for (let index = latest - 1; index >= FIRST_MONTH; index--) if (!have.has(index)) missing.push(index);
    for (const index of missing.slice(0, MONTHS_PER_RUN - 1)) {
      const older = await loadMonth(index);
      if (!older) throw new Error(`戶政司 ${label(index)} 查無資料，但前後月份有，來源可能不完整。`);
      rows.push(...older);
    }
    return {
      tables: [{ model: 'MonthlyTownshipPopulation', keys: ['year', 'month', 'townshipCode'], rows }],
      dates: rows.map((p) => monthStart(p.year, p.month)),
      sourceLastModified: null,
    };
  });
