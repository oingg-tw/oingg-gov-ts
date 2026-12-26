import { AsyncLocalStorage } from 'node:async_hooks';
import { createHash } from 'node:crypto';
import { getObject, getObjectMetadata, listObjects, putObjectIfAbsent, type GcsObject } from '@/adapters/gcs/client';
import { config, readCleanEnv } from '@/shared/config';

// 銅層（使用者 2026-11-11 定的，格式照五個上游服務共用的 v1）：每次向上游抓的回應，不管成功失敗，都先原樣存進
// GCS 再解析；2026-11-12 起跟同一網址上次存的一樣（sha256 和狀態碼都同）就不再存，記上次那個檔（見 reusableObject）。
// BRONZE_BUCKET 決定寫哪裡：正式環境和本機寫 DEV 都是 oingg-gov-bronze（只增不刪、長期保留；使用者 2026-12-24 定，
// 不另外留測試用的 bucket）。寫不進 GCS 不擋匯入：記一筆 [bronze-write-failed] ERROR，
// log 指標 bronze_write_failures 會發告警（scripts/log-metric-bronze-write-failures.yaml）。
//
// 一個 /api/ingest 請求是一次匯入：shared/bronzeRun.ts 用 runRawContext 開範圍，這次存的 gs:// 網址由
// adapters/prisma 寫進 ingestion_runs.raw_objects。帶 replayRunId 時不連上游，照網址回放那次存的檔，
// 原本的解析程式照跑。

export interface UpstreamResponse {
  ok: boolean; // 2xx
  status: number;
  headers: Headers;
  body: Buffer<ArrayBuffer>;
}

// 上游的 Last-Modified（來源那邊更新檔案的時間，記進 ingestion_runs.source_last_modified）；沒有或解析不了就是 null。
export const lastModifiedOf = (response: UpstreamResponse): Date | null => {
  const raw = response.headers.get('last-modified');
  const at = raw ? new Date(raw) : null;
  return at && !Number.isNaN(at.getTime()) ? at : null;
};

interface RawRun {
  dataset: string; // ingestion_runs.dataset；寫入失敗的 log 帶這個當指標標籤
  objects: string[]; // gs://<bucket>/<name>
  previous: string[]; // 這個資料集最近幾次匯入記的 raw_objects，找同一網址上次存的檔用（shared/bronzeRun.ts 帶進來）
  replay?: { refs: string[]; loaded: Map<string, GcsObject> };
}

const runs = new AsyncLocalStorage<RawRun>();

/** 這次是不是從銅層重跑：重跑的是舊檔，不能拿「資料夠不夠新」去判斷。 */
export const isReplay = (): boolean => runs.getStore()?.replay !== undefined;

export const runRawContext = <T>(dataset: string, replayRefs: string[] | undefined, fn: () => T, previous: string[] = []): T =>
  runs.run({ dataset, objects: [], previous, replay: replayRefs && { refs: replayRefs, loaded: new Map() } }, fn);

export const currentRawObjects = (): string[] => [...(runs.getStore()?.objects ?? [])];

// 台灣沒有日光節約時間，台北時間固定是 UTC+8。回傳 'YYYY-MM-DDTHH:mm:ss.SSS'。
const taipeiTime = (at: Date): string => new Date(at.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 23);

// 路徑用解碼後的字元（中文檔名照原樣），萬用字元和控制字元保留 %XX；完整網址另外記在 source_url。
// oxlint-disable-next-line no-control-regex -- 就是要把控制字元編碼回去
const KEEP_ENCODED = /[*?[\]#\x00-\x1f\x7f]/g;
const pathSegment = (segment: string): string =>
  decodeURIComponent(segment).replace(KEEP_ENCODED, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`);

// <來源主機>/<端點路徑>/：查詢參數不進路徑，同一端點不同參數的請求（央行）共用這一層。
const endpointFolder = (url: string): string => {
  const { host, pathname } = new URL(url);
  return [host, ...pathname.split('/').filter(Boolean).map(pathSegment), ''].join('/');
};

// <來源主機>/<端點路徑>/<台北日期>/<台北時間 HHmmssSSS>_<sha256 前 12 碼>.<副檔名>
export const rawObjectName = (url: string, at: Date, sha256: string, ext: string): string => {
  const local = taipeiTime(at);
  return `${endpointFolder(url)}${local.slice(0, 10)}/${local.slice(11).replace(/[:.]/g, '')}_${sha256.slice(0, 12)}.${ext}`;
};

const parseRef = (ref: string): { bucket: string; name: string } => {
  const match = /^gs:\/\/([^/]+)\/(.+)$/.exec(ref);
  if (!match) throw new Error(`raw_objects 的 ${ref} 不是 gs:// 網址`);
  return { bucket: match[1]!, name: match[2]! };
};

const replayFrom = async (run: RawRun, url: string): Promise<UpstreamResponse> => {
  const wanted = encodeURI(url);
  for (const ref of run.replay!.refs) {
    const { bucket, name } = parseRef(ref);
    let stored = run.replay!.loaded.get(ref);
    if (!stored) {
      stored = await getObject(bucket, name);
      run.replay!.loaded.set(ref, stored);
    }
    const meta = stored.metadata;
    if (meta.source_url !== wanted) continue;
    run.objects.push(`gs://${bucket}/${name}`);
    const headers = new Headers({ 'content-type': stored.contentType });
    if (meta.last_modified) headers.set('last-modified', meta.last_modified);
    const status = Number(meta.http_status);
    return { ok: status >= 200 && status < 300, status, headers, body: stored.body };
  }
  throw new Error(`要重跑的那次匯入沒有存 ${url} 的原始回應`);
};

// 擋 Cloud Run 連線的來源（銀行局 2026-12-27 實測，從台灣的電腦連得到）：正式環境不連，改讀 scripts/fetchLocalOnly.ts 在台灣的電腦抓好、存進銅層的那份。
const LOCAL_ONLY_HOSTS = new Set(['www.banking.gov.tw']);

/** 銅層裡某個網址存過的成功回應，舊的在前。不看 ingestion_runs，所以別台機器存的也找得到。 */
export const storedRefs = async (bucket: string, url: string): Promise<string[]> =>
  (await listObjects(bucket, endpointFolder(url)))
    .filter(({ metadata }) => metadata.source_url === encodeURI(url) && metadata.http_status?.startsWith('2'))
    .map(({ name }) => `gs://${bucket}/${name}`)
    .sort();

const fromLocalFetch = async (run: RawRun, bucket: string, url: string): Promise<UpstreamResponse> => {
  const latest = (await storedRefs(bucket, url)).at(-1);
  if (!latest) throw new Error(`銅層沒有 ${url}：這個來源擋 Cloud Run，要先在台灣的電腦跑 scripts/fetchLocalOnly.ts。`);
  return replayFrom({ ...run, replay: { refs: [latest], loaded: new Map() } }, url);
};

// bucket 只增不刪，檔案的 metadata 不會變，讀過就記著。同一個端點一次抓幾十頁的，不記的話每一頁都要把前面的檔再查一遍。
const metadataByRef = new Map<string, Record<string, string>>();

// 同一網址最近一次存的檔：從新到舊看這次和最近幾次匯入記的檔，只取最新那一個，所以 A → B → A 的第三次照樣存。
// 端點路徑不含查詢參數，要讀 metadata 的 source_url 才分得出是哪個請求。別的 bucket 的檔不算（DEV 分支裡有 PRD 的紀錄）。
const latestStored = async (run: RawRun, bucket: string, url: string): Promise<{ ref: string; metadata: Record<string, string> } | undefined> => {
  const folder = `gs://${bucket}/${endpointFolder(url)}`;
  const candidates = [...new Set([...run.objects, ...run.previous])].filter((ref) => ref.startsWith(folder)).sort().reverse();
  for (const ref of candidates) {
    const metadata = metadataByRef.get(ref) ?? (await getObjectMetadata(bucket, ref.slice(`gs://${bucket}/`.length)));
    metadataByRef.set(ref, metadata);
    if (metadata.source_url === encodeURI(url)) return { ref, metadata };
  }
  return undefined;
};

// 拿來比「內容一樣」的形式；來源每次回應都帶產生時間時由呼叫端給（見 adapters/cbc）。存的檔和 sha256 照舊是原始 bytes。
export type Comparable = (body: Buffer) => string;

// 可以沿用的上次那個檔。重跑會回傳檔裡存的狀態碼，所以內容一樣但狀態碼不同（例如同一頁的 200 和 503）也要另存。
// 查不到上次的檔或查失敗就照存。
const reusableObject = async (run: RawRun, bucket: string, url: string, response: UpstreamResponse, sha256: string, comparable?: Comparable) => {
  try {
    const latest = await latestStored(run, bucket, url);
    if (!latest || latest.metadata.http_status !== String(response.status)) return undefined;
    if (latest.metadata.sha256 === sha256) return latest.ref;
    if (!comparable) return undefined;
    const { body } = await getObject(bucket, latest.ref.slice(`gs://${bucket}/`.length));
    return comparable(body) === comparable(response.body) ? latest.ref : undefined;
  } catch (error) {
    console.warn(`[bronze] 找不到 ${url} 上次存的檔，照存：${error instanceof Error ? error.message : String(error)}`);
    return undefined;
  }
};

// PRD 的 Neon endpoint（pooler 和直連的主機名都以它開頭）。
const PRD_DATABASE_ENDPOINT = 'ep-delicate-dream-az4wuglk';
const usesPrdDatabase = (): boolean => {
  try {
    return new URL(process.env.DATABASE_URL ?? '').hostname.startsWith(PRD_DATABASE_ENDPOINT);
  } catch {
    return false;
  }
};

// 銅層紀錄寫不進去（GCS 的檔、或 ingestion_runs 那一列的 raw_objects）都記這一行，bronze_write_failures 告警照 dataset 算。
export const logWriteFailure = (dataset: string, url: string, error: string): void =>
  console.error(JSON.stringify({ severity: 'ERROR', message: `[bronze-write-failed] ${dataset} ${url}：${error}`, dataset, source_url: url, error }));

// 同一個網域一次只開一個請求，抓完隨機等 1～2 秒再抓下一個（使用者 2026-12-26 定的，照禮貌爬蟲的做法）。戶政司一輪 32 個檔連著抓，回過「連線數已達上限」。
// 同時發出的請求會排隊。服務只有一個實例，排隊記在記憶體就夠。對方要我們等更久（429、503）時這次匯入就失敗，排程隔 10 分鐘再試。
const HOST_GAP_MS = 1_000;
const hostQueues = new Map<string, Promise<unknown>>();
export const inHostTurn = <T>(url: string, download: () => Promise<T>): Promise<T> => {
  const { host } = new URL(url);
  const turn = (hostQueues.get(host) ?? Promise.resolve()).then(download);
  const pause = () => new Promise((resolve) => setTimeout(resolve, HOST_GAP_MS * (1 + Math.random())));
  hostQueues.set(host, turn.then(pause, pause));
  return turn;
};

// download 要對任何 HTTP 狀態都回傳（不要遇到 4xx/5xx 就丟錯），錯誤回應也要存；要不要丟錯由呼叫端看 ok 決定。
export const keepUpstream = async (
  url: string,
  ext: string,
  download: () => Promise<UpstreamResponse>,
  method = 'GET',
  comparable?: Comparable
): Promise<UpstreamResponse> => {
  const run = runs.getStore();
  if (run?.replay) return replayFrom(run, url);
  // 本機連 PRD 資料庫時一律不連上游：正式資料只由 Cloud Run 寫，ingestion_runs.revision 才查得到是哪一版寫的。
  // 重跑只讀銅層，不受影響。
  if (!config.isProduction && usesPrdDatabase()) {
    throw new Error(`本機連的是 PRD 資料庫，不能連上游匯入（${url}）：這種匯入只能在 Cloud Run 跑，重跑請帶 replayRunId。`);
  }

  const bucket = readCleanEnv('BRONZE_BUCKET');
  if (config.isProduction && run && bucket && LOCAL_ONLY_HOSTS.has(new URL(url).host)) return fromLocalFetch(run, bucket, url);

  const response = await inHostTurn(url, download);
  if (!run || !bucket) {
    if (config.isProduction) logWriteFailure(run?.dataset ?? 'unknown', url, run ? '沒設 BRONZE_BUCKET' : '不在匯入範圍裡');
    else if (run) console.warn('[bronze] 沒設 BRONZE_BUCKET，這次的原始回應沒存（本機要設 oingg-gov-bronze）');
    return response;
  }

  const at = new Date();
  const sha256 = createHash('sha256').update(response.body).digest('hex');
  const reuse = await reusableObject(run, bucket, url, response, sha256, comparable);
  if (reuse) {
    run.objects.push(reuse);
    return response;
  }
  const name = rawObjectName(url, at, sha256, ext);
  const lastModified = response.headers.get('last-modified');
  const etag = response.headers.get('etag');
  try {
    const metadata = {
      source_url: encodeURI(url),
      method,
      http_status: String(response.status),
      fetched_at: `${taipeiTime(at)}+08:00`,
      sha256,
      ...(process.env.K_REVISION ? { revision: process.env.K_REVISION } : {}),
      ...(lastModified ? { last_modified: lastModified } : {}),
      ...(etag ? { etag } : {}),
    };
    await putObjectIfAbsent(bucket, name, response.body, response.headers.get('content-type') ?? 'application/octet-stream', metadata);
    metadataByRef.set(`gs://${bucket}/${name}`, metadata);
    run.objects.push(`gs://${bucket}/${name}`);
  } catch (error) {
    logWriteFailure(run.dataset, url, error instanceof Error ? error.message : String(error));
  }
  return response;
};

// 排程每次嘗試的上限是 180 秒，Node 的 fetch 自己要等 300 秒才放棄：上游卡住時請求被排程切斷，這次就沒有失敗紀錄，錯誤也查不到
// 是哪個網址（2026-12-22 ECB 那次跑了 177.8 秒）。一次匯入最多連抓 4 個網址（ECB），40 秒 × 4 還在 180 秒裡；平常每個都在 10 秒內。
const FETCH_TIMEOUT_MS = 40_000;

// 連不上（DNS、TCP、TLS 握手）還是連上了沒回應。連不上時換一台執行個體常常就好，連上了沒回應多半是對方的問題，處理方式不同。
const CONNECT_ERROR_CODES = new Set(['UND_ERR_CONNECT_TIMEOUT', 'ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', 'EHOSTUNREACH', 'ENETUNREACH']);
const logUpstreamFailure = (url: string, error: unknown, startedAt: number): void => {
  const cause = error instanceof Error && error.cause instanceof Error ? error.cause : error;
  const causeCode = (cause as { code?: unknown } | undefined)?.code; // 逾時的 DOMException 的 code 是數字，看 name 才懂
  const code = typeof causeCode === 'string' ? causeCode : error instanceof Error ? error.name : 'unknown';
  const phase = CONNECT_ERROR_CODES.has(code) ? 'connect' : 'response';
  const { host } = new URL(url);
  console.warn(JSON.stringify({ severity: 'WARNING', message: `[upstream-failed] ${host} ${phase === 'connect' ? '連不上' : '連上了沒回完'}（${code}）`, host, phase, code, elapsed_ms: Date.now() - startedAt }));
};

export const fetchUpstream = (url: string, ext: string, init?: RequestInit, comparable?: Comparable): Promise<UpstreamResponse> =>
  keepUpstream(
    url,
    ext,
    async () => {
      const startedAt = Date.now();
      try {
        const response = await fetch(url, { ...init, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
        return { ok: response.ok, status: response.status, headers: response.headers, body: Buffer.from(await response.arrayBuffer()) };
      } catch (error) {
        logUpstreamFailure(url, error, startedAt);
        // Node 的 fetch 只說「fetch failed」，逾時、連線被重設、DNS 這些原因在 cause 裡；不帶出來，502 的 log 查不到根因
        if (error instanceof Error && error.name === 'TimeoutError') throw new Error(`上游超過 ${FETCH_TIMEOUT_MS / 1000} 秒沒回完（${url}）`, { cause: error });
        const cause = error instanceof Error ? error.cause : undefined;
        if (!(cause instanceof Error)) throw error;
        const code = (cause as NodeJS.ErrnoException).code;
        throw new Error(`${(error as Error).message}: ${code ? `${code} ` : ''}${cause.message}`, { cause: error });
      }
    },
    init?.method ?? 'GET',
    comparable
  );
