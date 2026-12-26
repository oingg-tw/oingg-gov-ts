import type { Request, Response } from 'ultimate-express';
import prisma from '@/adapters/prisma/index';
import { config } from '@/shared/config';
import { DATASET_BY_JOB } from '@/shared/ingestDatasets';
import { INGEST_GROUPS } from '@/shared/ingestGroups';

// 一輪是第一次加三次重試，各隔 20 分鐘；三小時內成功過的就是這一輪已經抓到的，重試時跳過。
// 要馬上再抓一次剛成功的，直接打那一份自己的 /api/ingest/<x>。
const ROUND_MS = 3 * 60 * 60 * 1000;
// Cloud Scheduler 一次最長 30 分鐘。滿 25 分鐘不再開始新的，回失敗，下一次重試接著跑。
const MAX_RUN_MS = 25 * 60 * 1000;
const STALE_MS = 14 * 24 * 60 * 60 * 1000;

const logLine = (severity: 'ERROR' | 'INFO', message: string, fields: object): void => (severity === 'ERROR' ? console.error : console.log)(JSON.stringify({ severity, message, ...fields }));

/** 打自己的 /api/ingest/<job>：限流、銅層、ingestion_runs、錯誤 log 都跟單獨觸發時一樣。 */
const ingestOne = async (job: string, taskSecret: string): Promise<string | null> => {
  const host = config.isProduction ? '127.0.0.1' : 'localhost';
  try {
    const response = await fetch(`http://${host}:${config.port}/api/ingest/${job}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Task-Secret': taskSecret },
      body: '{}',
    });
    const text = await response.text();
    return response.ok ? null : `HTTP ${response.status} ${text.slice(0, 500)}`;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
};

const datasetOf = (job: string): string => DATASET_BY_JOB[job]!;

export const ingestGroup = async (req: Request, res: Response) => {
  const group = req.params.group ?? '';
  const jobs = INGEST_GROUPS[group];
  if (!jobs) return res.status(404).json({ message: `Unknown ingest group: ${group}` });

  const startedAt = Date.now();
  const recent = await prisma.ingestionRun.findMany({
    where: { dataset: { in: jobs.map(datasetOf) }, status: 'success', completedAt: { gte: new Date(startedAt - ROUND_MS) } },
    distinct: ['dataset'],
    select: { dataset: true },
  });
  const already = new Set(recent.map((run) => run.dataset));

  const succeeded: string[] = [];
  const failed: { job: string; dataset: string; error: string }[] = [];
  const notRun: string[] = [];
  const skipped = jobs.filter((job) => already.has(datasetOf(job)));
  for (const job of jobs) {
    if (already.has(datasetOf(job))) continue;
    if (Date.now() - startedAt > MAX_RUN_MS) {
      notRun.push(job);
      continue;
    }
    const error = await ingestOne(job, String(req.headers['x-task-secret']));
    if (error === null) succeeded.push(job);
    else failed.push({ job, dataset: datasetOf(job), error });
  }

  if (group === 'gov-macro-daily' && isTaipeiFriday(startedAt)) await logStale(startedAt);

  const result = { group, seconds: Math.round((Date.now() - startedAt) / 1000), succeeded, skipped, failed, notRun };
  if (failed.length === 0 && notRun.length === 0) {
    logLine('INFO', `[group-done] ${group}：${succeeded.length} 份成功、${skipped.length} 份這一輪已經抓過`, { group, seconds: result.seconds });
    return res.status(200).json(result);
  }
  logLine('ERROR', `[group-failed] ${group}：沒抓到 ${[...failed.map((f) => f.job), ...notRun].join('、')}`, result);
  return res.status(502).json(result);
};

// 台灣沒有日光節約，固定 +8
const isTaipeiFriday = (ms: number): boolean => new Date(ms + 8 * 60 * 60 * 1000).getUTCDay() === 5;

/**
 * 14 天沒成功＝每週那兩支連續兩週都沒抓到，告警 dataset_stale 看這行 log。放在週五清晨的每日那支查：週四那輪連同重試都結束了，
 * 一週只寄一次；每週那支整支沒跑、跑到一半掛掉也查得到。
 */
const logStale = async (now: number): Promise<void> => {
  const datasets = [...new Set(Object.values(INGEST_GROUPS).flat().map(datasetOf))];
  const last = await prisma.ingestionRun.groupBy({ by: ['dataset'], where: { dataset: { in: datasets }, status: 'success' }, _max: { completedAt: true } });
  const lastSuccessAt = new Map(last.map((row) => [row.dataset, row._max.completedAt]));
  for (const dataset of datasets) {
    const at = lastSuccessAt.get(dataset) ?? null;
    if (at === null || now - at.getTime() > STALE_MS) logLine('ERROR', `[dataset-stale] ${dataset}：超過 14 天沒有成功`, { dataset, lastSuccessAt: at });
  }
};
