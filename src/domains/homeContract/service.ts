import AdmZip from 'adm-zip';
import prisma from '@/adapters/prisma/index';
import { contractKey, parseHomeContractPrices, parseHomeContracts, type HomeContractPoint } from '@/domains/homeContract/parser';
import { fetchUpstream } from '@/shared/bronze';
import { OUTBOUND_USER_AGENT } from '@/shared/config';
import { createManyChunked } from '@/shared/createManyChunked';
import { latestDate, quarterStart, recordIngestionRun } from '@/shared/ingestionRun';
import type { IngestSeriesResult } from '@/shared/ingestSeries';
import { upsertRows } from '@/shared/upsertRows';

// 聯徵中心「個人購置房屋契約價格資料」（data.gov.tw/dataset/11724），一季換一次檔。分位數只有最新一季，逐筆的是 2023 年第 1 季起整段。
const ZIP_URL = 'https://www.jcic.org.tw/jcweb/en/services/inquiry/public/files/Contract_Price.zip';
export const EXPORT_DATASET = 'v_home_contracts'; // = export view 名；v_quarterly_home_contract_prices 同一次匯入寫

const load = async () => {
  const response = await fetchUpstream(ZIP_URL, 'zip', { headers: { 'User-Agent': OUTBOUND_USER_AGENT } });
  if (!response.ok) throw new Error(`聯徵中心買房契約單價下載失敗：HTTP ${response.status}`);
  const zip = new AdmZip(response.body);
  const read = (name: string): string => {
    const entry = zip.getEntry(name);
    if (!entry) throw new Error(`聯徵中心買房契約單價的 ZIP 裡沒有 ${name}。`);
    return new TextDecoder().decode(entry.getData()); // 會去掉 BOM
  };
  const prices = parseHomeContractPrices(read('TABLE_A.csv'), read('TABLE_B.csv'));
  const contracts = parseHomeContracts(read('TABLE_C.csv'));
  if (prices.length === 0 || contracts.length === 0) throw new Error('聯徵中心買房契約單價：來源沒有任何資料列。');
  return { prices, contracts };
};

/** 來源沒有編號，不能同鍵覆寫：跟資料庫比過，多的新增、不見的刪掉，沒變的列不動。 */
const replaceContracts = async (contracts: HomeContractPoint[]): Promise<void> => {
  const stored = new Map((await prisma.homeContract.findMany()).map(({ id, ...row }) => [contractKey(row as HomeContractPoint), id]));
  const added = contracts.filter((contract) => !stored.delete(contractKey(contract)));
  const gone = [...stored.values()];
  if (gone.length > 0 && gone.length > contracts.length * 0.5) throw new Error(`聯徵中心買房契約單價：這次有 ${gone.length} 筆不見了，超過一半，先不刪，請看檔案是不是換了內容。`);
  await prisma.$transaction(
    async (tx) => {
      for (let i = 0; i < gone.length; i += 5000) await tx.homeContract.deleteMany({ where: { id: { in: gone.slice(i, i + 5000) } } });
      await createManyChunked((data) => tx.homeContract.createMany({ data }), added);
    },
    { timeout: 120_000 }
  );
  console.log(`[home-contract] 新增 ${added.length}、刪除 ${gone.length}`);
};

export const ingestHomeContract = async (): Promise<IngestSeriesResult> => {
  let loaded: Awaited<ReturnType<typeof load>>;
  try {
    loaded = await load();
  } catch (error) {
    await recordIngestionRun({ dataset: EXPORT_DATASET, status: 'failed', dataDate: null, rowCount: 0 });
    return { success: false, totalPoints: 0, error: error instanceof Error ? error.message : String(error) };
  }
  const { prices, contracts } = loaded;
  await upsertRows('QuarterlyHomeContractPrice', ['year', 'quarter', 'countyCode', 'buildingType'], prices);
  await replaceContracts(contracts);
  await recordIngestionRun({ dataset: EXPORT_DATASET, status: 'success', dataDate: latestDate(contracts.map((c) => quarterStart(c.year, c.quarter))), rowCount: contracts.length });
  return { success: true, totalPoints: prices.length + contracts.length };
};
