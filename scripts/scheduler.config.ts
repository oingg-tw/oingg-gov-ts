/**
 * Cloud Scheduler 的「意圖排程表」，唯一依據：改排程改這裡，再跑 scripts/reconcileScheduler.ts，
 * 不要手動 `gcloud scheduler jobs update`。reconcile 不會刪 job，拿掉或改名後舊的要手動刪。
 *
 * 四支，每支依序抓一組資料集，哪一份在哪一組看 src/shared/ingestGroups.ts（使用者 2026-12-26 確認）。加新資料集只要放進一組，不用加排程。
 * - **原則：併在一起不多花錢，所以不為了省而讓任何一份變慢。** 每天會變的、公布隔天就要有的放每日；來源只留最新一份的放
 *   gov-latest-only-weekly；其他有整段歷史的放 gov-history-weekly。
 * - **週日不抓、週六照抓**（使用者 2026-11-14 定）：週五晚上才出來的資料，週六清晨就要進來。
 * - 兩支每週的排在不同天：重試隔 20 分鐘，中間不能有別支讓同一台執行個體一直醒著（換一台常常就連得上來源）。
 * - 有一份沒抓到整支就回失敗，重試只補沒抓到的（src/shared/ingestGroupHandler.ts）。
 */
export interface SchedulerJobConfig {
  name: string;
  path: string;
  schedule: string;
}

export const schedulerConfig = {
  // 一定要明確指定 project：多個 oingg session 共用同一份 gcloud 設定，active project 會被別的
  // session 切走（2026-09-29 實測被切到 oingg-bff，這支腳本當場失敗）。沒有這一行的話腳本會跟著
  // 環境跑，最壞情況是把 job 建到別人的專案裡。
  project: 'oingg-gov',
  region: 'asia-southeast1',
  serviceUrl: 'https://oingg-gov-ts-5i2shv7yca-as.a.run.app',
  serviceAccount: 'gov-scheduler-invoker@oingg-gov.iam.gserviceaccount.com',
  taskSecretName: 'gov-task-secret', // 跟 cloudbuild.yaml --set-secrets 用的同一個 Secret Manager secret
  defaults: {
    timeZone: 'Asia/Taipei',
    // 失敗後每 20 分鐘重試一次、最多 3 次（非即時的後台同一套，oingg-admin-vue docs/排程重試規則.md）：隔 20 分鐘多半已經換一台執行個體。
    // 次數和間隔跟告警「4 次都失敗才寄」綁在一起（scripts/alert-policy-scheduler-attempt-failures.json 的 thresholdValue、alignmentPeriod），改了要一起改
    maxRetryAttempts: 3,
    minBackoff: '1200s',
    maxBackoff: '1200s',
    attemptDeadline: '1800s',
  },
  jobs: [
    { name: 'gov-fund-nav-daily', path: '/api/ingest-group/gov-fund-nav-daily', schedule: '2 22 * * *' },
    { name: 'gov-macro-daily', path: '/api/ingest-group/gov-macro-daily', schedule: '5 3 * * 1-6' },
    { name: 'gov-latest-only-weekly', path: '/api/ingest-group/gov-latest-only-weekly', schedule: '30 3 * * 2' },
    { name: 'gov-history-weekly', path: '/api/ingest-group/gov-history-weekly', schedule: '30 3 * * 4' },
  ] satisfies SchedulerJobConfig[],
};
