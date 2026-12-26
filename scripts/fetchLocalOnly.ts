/**
 * 在台灣的電腦抓「擋 Cloud Run」的來源（銀行局），原樣存進銅層；正式環境每週匯入時讀最新那份（src/shared/bronze.ts 的
 * LOCAL_ONLY_HOSTS）。跟上次存的一樣就不再存。來源每月更新，每月跑一次就夠。不碰資料庫。
 *
 *   npx tsx scripts/fetchLocalOnly.ts
 *
 * 權杖用本機的服務帳號設定檔 gov-ops 拿（只能往銅層新增檔案，見 CLAUDE.md「本機 gcloud」）。
 */
import { execFileSync } from 'node:child_process';
import { fetchOpenDataCsv } from '../src/adapters/openData/client';
import { CSV_URL as assetQuality, EXPORT_DATASET as assetQualityDataset } from '../src/domains/monthlyBankAssetQuality/service';
import { CSV_URL as issuerStatistic, EXPORT_DATASET as issuerStatisticDataset } from '../src/domains/monthlyCreditCardIssuerStatistic/service';
import { CSV_URLS as issuerTerm, EXPORT_DATASET as issuerTermDataset } from '../src/domains/creditCardIssuerTerm/service';
import { currentRawObjects, runRawContext, storedRefs } from '../src/shared/bronze';

const BUCKET = 'oingg-gov-bronze';
const files: [string, string][] = [
  [assetQualityDataset, assetQuality],
  [issuerStatisticDataset, issuerStatistic],
  ...Object.values(issuerTerm).map((url): [string, string] => [issuerTermDataset, url]),
];

const main = async () => {
  process.env.BRONZE_BUCKET = BUCKET;
  // Windows 上 gcloud 是 gcloud.cmd，要 shell: true 才找得到（同 reconcileScheduler.ts）
  process.env.GCS_ACCESS_TOKEN = execFileSync('gcloud', ['auth', 'print-access-token', '--configuration=gov-ops'], { encoding: 'utf-8', shell: true }).trim();
  for (const [dataset, url] of files) {
    const before = await storedRefs(BUCKET, url);
    const stored = await runRawContext(dataset, undefined, async () => (await fetchOpenDataCsv(url), currentRawObjects()), before);
    if (stored.length === 0) throw new Error(`${url} 抓到了但沒存進銅層，原因見上面的 [bronze-write-failed]。`);
    console.log(`${dataset} ${before.includes(stored[0]!) ? '跟上次一樣' : '有新檔'}：${stored[0]}`);
  }
};

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
