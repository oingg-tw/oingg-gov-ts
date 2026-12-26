import prisma from '@/adapters/prisma/index';
import { fetchOpenDataCsv } from '@/adapters/openData/client';
import { fetchRisMonth } from '@/adapters/ris/client';
import { parseRisCsv, TownshipAggregator, type MonthlyTownshipPopulationPoint } from '@/domains/monthlyTownshipPopulation/parser';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 戶政司 OpenAPI：ODRP014 各村里戶數和單一年齡人口（data.gov.tw 77132）；出生、死亡、結婚、離婚 2020-09 起是 ODRP060（131138，含同婚），
// 之前是 ODRP010（77140，只有異性）。2026-12-26 逐月探過：2022-03 沒有出生死亡；2024-08、2026-04 的欄名變成中文，而且掉了第一個里（板橋留侯里）。
// 這幾個月改用平臺上的檔案；以後哪個月欄名又變中文，fetchRisMonth 會丟錯，來這裡補一筆。
// 一個月約 40 MB，一次只抓得了幾個月：每次重抓最新一個月，再往前補還沒有的月份，補完就只剩最新那個月。
export const EXPORT_DATASET = 'v_monthly_township_populations'; // = export view 名
const FIRST_MONTH = 2018 * 12; // 2018-01，更早的查無資料
const FIRST_SAME_SEX_MONTH = 2020 * 12 + 8; // 2020-09
const FILES = 'https://opdadm.moi.gov.tw/api/v1/no-auth/resource/api/dataset';
const VITALS_FILES: Record<number, string> = {
  [2022 * 12 + 2]: 'F6CC65BA-B0EF-4C36-843A-27128DDBC824/resource/389A8440-FF51-497F-9AD8-5C201812A10C',
  [2024 * 12 + 7]: 'F6CC65BA-B0EF-4C36-843A-27128DDBC824/resource/C198AE86-B8AF-4635-9AEE-FA82F60E28AD',
};
const POPULATION_FILES: Record<number, string> = {
  [2024 * 12 + 7]: '2C7688CB-B505-4D00-B11C-66C4D31B024F/resource/D92C4FA1-9D76-49C2-9681-29BDFA145418',
  [2026 * 12 + 3]: '2C7688CB-B505-4D00-B11C-66C4D31B024F/resource/44EDEF1F-EBDC-4CF0-9C6D-E845875CECF1',
};
const MONTHS_PER_RUN = 4; // 一個月約 25 秒，排程每次最多等 180 秒

const label = (index: number): string => `${Math.floor(index / 12) - 1911}${String((index % 12) + 1).padStart(2, '0')}`; // 民國年月

const loadFile = async (file: string) => parseRisCsv((await fetchOpenDataCsv(`${FILES}/${file}/download`)).content);

const loadMonth = async (index: number): Promise<MonthlyTownshipPopulationPoint[] | null> => {
  const month = new TownshipAggregator(Math.floor(index / 12), (index % 12) + 1);
  // 先抓小的那支，還沒公布就不用下載大的
  const vitalsFile = VITALS_FILES[index];
  if (vitalsFile) month.addVitals(await loadFile(vitalsFile));
  else if ((await fetchRisMonth(index >= FIRST_SAME_SEX_MONTH ? 'ODRP060' : 'ODRP010', label(index), month.addVitals)) === null) return null;
  const populationFile = POPULATION_FILES[index];
  if (populationFile) month.addPopulation(await loadFile(populationFile));
  else if ((await fetchRisMonth('ODRP014', label(index), month.addPopulation)) === null) throw new Error(`戶政司 ${label(index)} 有出生死亡、沒有人口資料。`);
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
