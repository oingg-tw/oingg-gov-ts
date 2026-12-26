import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { Request, Response } from 'ultimate-express';
import { withoutPreparedTime } from '@/adapters/cbc/index';
import { withoutCloudflareParams } from '@/adapters/fed/client';
import { currentRawObjects, fetchUpstream, inHostTurn, keepUpstream, rawObjectName, runRawContext, type UpstreamResponse } from '@/shared/bronze';
import { bronzeRun } from '@/shared/bronzeRun';
import { config } from '@/shared/config';
import { requireRecentMonth } from '@/shared/ingestionRun';
import { DATASET_BY_JOB, pickRunsToReplay } from '@/shared/ingestDatasets';
import { BACKUP, INGEST_GROUPS, UNSCHEDULED } from '@/shared/ingestGroups';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

// 銅層 v1：每次抓到的回應先原樣存進 GCS 再解析，錯誤回應也存；跟同一網址上次存的一樣就記上次那個檔；
// 寫不進去不擋匯入、記 [bronze-write-failed]；帶 replayRunId 時改回放存過的檔。
const gcs = vi.hoisted(() => ({ putObjectIfAbsent: vi.fn(), getObject: vi.fn(), getObjectMetadata: vi.fn(), listObjects: vi.fn() }));
const db = vi.hoisted(() => ({ ingestionRun: { findUnique: vi.fn() } }));
vi.mock('@/adapters/gcs/client', () => gcs);
vi.mock('@/adapters/prisma/index', () => ({ default: db }));

const NAV_URL = 'https://www.sitca.org.tw/MemberK0000/F/03/nav.csv';
const response = (status: number, text: string): UpstreamResponse => ({
  ok: status >= 200 && status < 300,
  status,
  headers: new Headers({ 'content-type': 'text/csv', 'last-modified': 'Tue, 11 Nov 2026 13:00:00 GMT' }),
  body: Buffer.from(text),
});
const inRun = <T>(fn: () => Promise<T>, replayRefs?: string[], previous?: string[]) =>
  runRawContext('v_fund_daily_navs', replayRefs, async () => [await fn(), currentRawObjects()] as const, previous);
const sha = (text: string) => createHash('sha256').update(text).digest('hex');
const navRef = (day: string, text: string) => `gs://bronze-test/www.sitca.org.tw/MemberK0000/F/03/nav.csv/${day}/220200000_${sha(text).slice(0, 12)}.csv`;
// getObjectMetadata 照 gs:// 網址回各檔存的 metadata
const storedObjects = (objects: Record<string, { url?: string; text: string; status?: string }>) =>
  gcs.getObjectMetadata.mockImplementation(async (bucket: string, name: string) => {
    const { url = NAV_URL, text, status = '200' } = objects[`gs://${bucket}/${name}`]!;
    return { source_url: url, http_status: status, sha256: sha(text) };
  });

beforeEach(() => {
  vi.clearAllMocks();
  // 同網域請求的間隔另外測，其他測試不真的等
  vi.spyOn(globalThis, 'setTimeout').mockImplementation((run: () => void) => {
    queueMicrotask(run);
    return 0 as unknown as NodeJS.Timeout;
  });
  process.env.BRONZE_BUCKET = 'bronze-test';
});
afterEach(() => {
  vi.restoreAllMocks();
  delete process.env.BRONZE_BUCKET;
});

describe('inHostTurn', () => {
  it('同一個網域一次一個、抓完等 1～2 秒，前一個失敗也照排；不同網域不用等', async () => {
    vi.restoreAllMocks();
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0.5); // 間隔固定 1.5 秒
    try {
      const events: string[] = [];
      const request = (name: string, url: string, fails = false) =>
        inHostTurn(url, async () => {
          events.push(`${name} 開始`);
          await new Promise((resolve) => setTimeout(resolve, 3_000));
          events.push(`${name} 結束`);
          if (fails) throw new Error(name);
        }).catch(() => {});
      void request('a1', 'https://turn-a.example/1', true);
      void request('a2', 'https://turn-a.example/2');
      void request('b1', 'https://turn-b.example/1');
      await vi.advanceTimersByTimeAsync(3_000);
      expect(events).toEqual(['a1 開始', 'b1 開始', 'a1 結束', 'b1 結束']);
      await vi.advanceTimersByTimeAsync(1_400);
      expect(events).not.toContain('a2 開始');
      await vi.advanceTimersByTimeAsync(200);
      expect(events.at(-1)).toBe('a2 開始');
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('bronze layer', () => {
  it('names objects by host, endpoint path, Taipei date and time, and content hash', () => {
    expect(rawObjectName(NAV_URL, new Date('2026-11-11T14:02:15.123Z'), 'abcdef0123456789', 'csv')).toBe(
      'www.sitca.org.tw/MemberK0000/F/03/nav.csv/2026-11-11/220215123_abcdef012345.csv'
    );
    // 查詢參數不進路徑；台北 03:02 是 UTC 前一天，日期要照台北
    expect(rawObjectName('https://cpx.cbc.gov.tw/API/DataAPI/Get?FileName=EG28D01en', new Date('2026-11-10T19:02:00.005Z'), 'ffff', 'json')).toBe(
      'cpx.cbc.gov.tw/API/DataAPI/Get/2026-11-11/030200005_ffff.json'
    );
    // 中文檔名解碼，萬用字元保留 %XX
    expect(rawObjectName('https://example.gov.tw/a/%E5%9F%BA%E9%87%91%2A.csv', new Date('2026-11-11T00:00:00.000Z'), 'ab', 'csv')).toBe(
      'example.gov.tw/a/基金%2A.csv/2026-11-11/080000000_ab.csv'
    );
  });

  it('stores the response with the v1 metadata and records its gs:// URL', async () => {
    const [got, objects] = await inRun(() => keepUpstream(NAV_URL, 'csv', async () => response(200, 'csv')));
    expect(got.body.toString()).toBe('csv');
    const [bucket, name, body, contentType, metadata] = gcs.putObjectIfAbsent.mock.calls[0]!;
    expect([bucket, body.toString(), contentType]).toEqual(['bronze-test', 'csv', 'text/csv']);
    expect(name).toMatch(/^www\.sitca\.org\.tw\/MemberK0000\/F\/03\/nav\.csv\/\d{4}-\d{2}-\d{2}\/\d{9}_[0-9a-f]{12}\.csv$/);
    expect(metadata).toMatchObject({ source_url: NAV_URL, method: 'GET', http_status: '200', last_modified: 'Tue, 11 Nov 2026 13:00:00 GMT' });
    expect(metadata.fetched_at).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}\+08:00$/);
    expect(metadata.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(objects).toEqual([`gs://bronze-test/${name}`]);
  });

  it('stores error responses too and leaves the decision to throw to the caller', async () => {
    const [got] = await inRun(() => keepUpstream(NAV_URL, 'csv', async () => response(503, 'busy')));
    expect(got.ok).toBe(false);
    expect(gcs.putObjectIfAbsent.mock.calls[0]![4]).toMatchObject({ http_status: '503' });
  });

  it('keeps the ingest going and logs [bronze-write-failed] when the store fails', async () => {
    gcs.putObjectIfAbsent.mockRejectedValueOnce(new Error('HTTP 403'));
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const [got, objects] = await inRun(() => keepUpstream(NAV_URL, 'csv', async () => response(200, 'csv')));
    expect(got.body.toString()).toBe('csv');
    expect(objects).toEqual([]);
    const logged = JSON.parse(errors.mock.calls[0]![0] as string);
    expect(logged).toMatchObject({ severity: 'ERROR', dataset: 'v_fund_daily_navs', source_url: NAV_URL });
    expect(logged.message).toMatch(/^\[bronze-write-failed\] /);
    errors.mockRestore();
  });

  it('replays a stored response by URL without downloading, whatever BRONZE_BUCKET says', async () => {
    delete process.env.BRONZE_BUCKET;
    gcs.getObject.mockResolvedValue({ body: Buffer.from('kept'), contentType: 'text/csv', metadata: { source_url: NAV_URL, http_status: '200', last_modified: 'Mon, 10 Nov 2026 13:00:00 GMT' } });
    const download = vi.fn();
    const ref = 'gs://oingg-gov-bronze/www.sitca.org.tw/MemberK0000/F/03/nav.csv/2026-11-10/220200000_aaa.csv';
    const [got, objects] = await inRun(() => keepUpstream(NAV_URL, 'csv', download), [ref]);
    expect(download).not.toHaveBeenCalled();
    expect(gcs.putObjectIfAbsent).not.toHaveBeenCalled();
    expect(gcs.getObject).toHaveBeenCalledWith('oingg-gov-bronze', 'www.sitca.org.tw/MemberK0000/F/03/nav.csv/2026-11-10/220200000_aaa.csv');
    expect([got.ok, got.body.toString(), got.headers.get('last-modified')]).toEqual([true, 'kept', 'Mon, 10 Nov 2026 13:00:00 GMT']);
    expect(objects).toEqual([ref]);
  });

  it('reuses the last object stored for the same URL when the content and status match', async () => {
    const same = navRef('2026-11-10', 'csv');
    // 同一個路徑、內容也一樣，但是另一個請求（查詢參數不同）
    const otherRequest = navRef('2026-11-11', 'csv');
    storedObjects({ [same]: { text: 'csv' }, [otherRequest]: { url: `${NAV_URL}?page=2`, text: 'csv' } });
    const [, objects] = await inRun(() => keepUpstream(NAV_URL, 'csv', async () => response(200, 'csv')), undefined, [otherRequest, 'gs://elsewhere/x.csv', same]);
    expect(gcs.putObjectIfAbsent).not.toHaveBeenCalled();
    expect(objects).toEqual([same]);
  });

  it('reads the metadata of each stored object only once', async () => {
    const pages = [navRef('2026-11-06', 'one'), navRef('2026-11-07', 'two')];
    storedObjects({ [pages[0]!]: { url: `${NAV_URL}?page=1`, text: 'one' }, [pages[1]!]: { url: `${NAV_URL}?page=2`, text: 'two' } });
    const fetchPage = (page: number) => inRun(() => keepUpstream(`${NAV_URL}?page=${page}`, 'csv', async () => response(200, `new ${page}`)), undefined, pages);
    for (const page of [3, 4, 5]) await fetchPage(page);
    expect(gcs.getObjectMetadata).toHaveBeenCalledTimes(2);
  });

  it('stores again when the latest object of the URL differs in content (A → B → A) or status', async () => {
    const a = navRef('2026-11-09', 'csv');
    const b = navRef('2026-11-10', 'changed');
    storedObjects({ [a]: { text: 'csv' }, [b]: { text: 'changed' } });
    await inRun(() => keepUpstream(NAV_URL, 'csv', async () => response(200, 'csv')), undefined, [a, b]);
    const busy = navRef('2026-11-11', 'csv');
    storedObjects({ [busy]: { text: 'csv', status: '503' } });
    await inRun(() => keepUpstream(NAV_URL, 'csv', async () => response(200, 'csv')), undefined, [busy]);
    expect(gcs.putObjectIfAbsent).toHaveBeenCalledTimes(2);
  });

  it('compares CBC responses without the time they were prepared', async () => {
    const cbcUrl = 'https://cpx.cbc.gov.tw/API/DataAPI/Get?FileName=EG28D01en';
    const cbc = (prepared: string, rate = '2.000') => `{"meta":{"prepared":"${prepared}","filename":"EG28D01en.px"},"data":{"dataSets":[["2026M06",${rate}]]}}`;
    const kept = cbc('2026/11/11 上午 05:02:06');
    const earlier = `gs://bronze-test/cpx.cbc.gov.tw/API/DataAPI/Get/2026-11-11/050206000_${sha(kept).slice(0, 12)}.json`;
    gcs.getObjectMetadata.mockResolvedValue({ source_url: cbcUrl, http_status: '200', sha256: sha(kept) });
    gcs.getObject.mockResolvedValue({ body: Buffer.from(kept), contentType: 'application/json', metadata: {} });
    const fetchCbc = (text: string) => inRun(() => keepUpstream(cbcUrl, 'json', async () => response(200, text), 'GET', withoutPreparedTime), undefined, [earlier]);
    const [, objects] = await fetchCbc(cbc('2026/11/12 上午 05:02:07'));
    expect(objects).toEqual([earlier]);
    expect(gcs.putObjectIfAbsent).not.toHaveBeenCalled();
    await fetchCbc(cbc('2026/11/12 上午 05:02:07', '2.125'));
    expect(gcs.putObjectIfAbsent).toHaveBeenCalledOnce();
  });

  it('compares Fed pages without the Cloudflare parameters injected into each response', () => {
    const page = (ray: string, level = '4.00-4.25') => `<td>${level}</td><script>d.innerHTML="window.__CF$cv$params={r:'${ray}',t:'MTc5NzgwNjgzMg=='};var u='/cdn-cgi/challenge-platform/scripts/jsd/main.js?ray=${ray}'";</script>`;
    const compare = (text: string) => withoutCloudflareParams(Buffer.from(text));
    expect(compare(page('a6d22fff0963ccc6'))).toBe(compare(page('a6d23cf1bdbb4880')));
    expect(compare(page('a6d22fff0963ccc6'))).not.toBe(compare(page('a6d22fff0963ccc6', '4.25-4.50')));
  });

  it('refuses to fetch upstream from a local process connected to the PRD database, but still replays', async () => {
    const original = process.env.DATABASE_URL;
    process.env.DATABASE_URL = 'postgresql://u:p@ep-delicate-dream-az4wuglk-pooler.example.neon.tech/neondb';
    try {
      const download = vi.fn();
      await expect(inRun(() => keepUpstream(NAV_URL, 'csv', download))).rejects.toThrow('PRD');
      expect(download).not.toHaveBeenCalled();
      gcs.getObject.mockResolvedValue({ body: Buffer.from('kept'), contentType: 'text/csv', metadata: { source_url: NAV_URL, http_status: '200' } });
      const [got] = await inRun(() => keepUpstream(NAV_URL, 'csv', download), ['gs://oingg-gov-bronze/x.csv']);
      expect(got.body.toString()).toBe('kept');
    } finally {
      if (original === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = original;
    }
  });

  it('reads the newest locally fetched copy of a source that blocks Cloud Run, only in production', async () => {
    const url = 'https://www.banking.gov.tw/webdowndoc?file=/a.csv';
    const stored = (day: string, source_url = url, http_status = '200') => ({ name: `www.banking.gov.tw/webdowndoc/${day}/000000000_x.csv`, metadata: { source_url, http_status } });
    gcs.listObjects.mockResolvedValue([stored('2026-12-27'), stored('2026-12-26'), stored('2026-12-28', url, '503'), stored('2026-12-29', url.replace('a.csv', 'b.csv'))]);
    gcs.getObject.mockResolvedValue({ body: Buffer.from('kept'), contentType: 'text/csv', metadata: { source_url: url, http_status: '200' } });
    const download = vi.fn(async () => response(200, 'live'));
    config.isProduction = true;
    try {
      const [got, objects] = await inRun(() => keepUpstream(url, 'csv', download));
      expect(got.body.toString()).toBe('kept');
      expect(objects).toEqual(['gs://bronze-test/www.banking.gov.tw/webdowndoc/2026-12-27/000000000_x.csv']);
      expect(download).not.toHaveBeenCalled();
      gcs.listObjects.mockResolvedValue([]);
      await expect(inRun(() => keepUpstream(url, 'csv', download))).rejects.toThrow('scripts/fetchLocalOnly.ts');
    } finally {
      config.isProduction = false;
    }
    expect((await inRun(() => keepUpstream(url, 'csv', download)))[0].body.toString()).toBe('live');
  });

  it('fails a locally fetched monthly source once its newest month is more than three months old, except on a replay', async () => {
    const october = [new Date('2026-09-01'), new Date('2026-10-01')];
    expect(() => requireRecentMonth('v_x', october, new Date('2027-01-31'))).not.toThrow();
    expect(() => requireRecentMonth('v_x', october, new Date('2027-02-01'))).toThrow('v_x 最新只到 2026-10');
    await inRun(async () => requireRecentMonth('v_x', october, new Date('2027-02-01')), ['gs://b/x.csv']);
  });

  it('stores when the last object cannot be read', async () => {
    gcs.getObjectMetadata.mockRejectedValueOnce(new Error('HTTP 403'));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const [, objects] = await inRun(() => keepUpstream(NAV_URL, 'csv', async () => response(200, 'csv')), undefined, [navRef('2026-11-08', 'csv')]); // 別的測試沒用過的檔：metadata 讀過就不再讀
    expect(gcs.putObjectIfAbsent).toHaveBeenCalledOnce();
    expect(objects).toEqual([`gs://bronze-test/${gcs.putObjectIfAbsent.mock.calls[0]![1]}`]);
    warn.mockRestore();
  });

  it('refuses to replay a URL the run did not store', async () => {
    gcs.getObject.mockResolvedValue({ body: Buffer.from(''), contentType: 'text/csv', metadata: { source_url: 'https://example.com/other.csv', http_status: '200' } });
    await expect(inRun(() => keepUpstream(NAV_URL, 'csv', vi.fn()), ['gs://b/x.csv'])).rejects.toThrow('沒有存');
  });

  it('puts the network cause into a failed fetch so the 502 log shows the root cause', async () => {
    const cause = Object.assign(new Error('Connect Timeout Error (attempted address: www.sitca.org.tw:443, timeout: 10000ms)'), { code: 'UND_ERR_CONNECT_TIMEOUT' });
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed', { cause })));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      await expect(inRun(() => fetchUpstream(NAV_URL, 'csv'))).rejects.toThrow(
        'fetch failed: UND_ERR_CONNECT_TIMEOUT Connect Timeout Error (attempted address: www.sitca.org.tw:443, timeout: 10000ms)'
      );
      expect(gcs.putObjectIfAbsent).not.toHaveBeenCalled();
      expect(JSON.parse(warn.mock.calls[0]![0] as string)).toMatchObject({ host: 'www.sitca.org.tw', phase: 'connect', code: 'UND_ERR_CONNECT_TIMEOUT' });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('gives up on a stuck upstream before the scheduler does, and says which URL', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new DOMException('The operation was aborted due to timeout', 'TimeoutError'));
    vi.stubGlobal('fetch', fetchMock);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      await expect(inRun(() => fetchUpstream(NAV_URL, 'csv'))).rejects.toThrow(`上游超過 40 秒沒回完（${NAV_URL}）`);
      expect(fetchMock.mock.calls[0]![1].signal).toBeInstanceOf(AbortSignal);
      expect(JSON.parse(warn.mock.calls[0]![0] as string)).toMatchObject({ phase: 'response', code: 'TimeoutError' });
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('job and dataset mapping', () => {
  it('每個資料集剛好在一組排程裡（或列在不排程；BACKUP 在兩組），每組剛好一支排程', () => {
    const jobs = [...Object.values(INGEST_GROUPS).flat(), ...UNSCHEDULED];
    const all = Object.keys(DATASET_BY_JOB);
    expect([...jobs].sort()).toEqual([...all, ...BACKUP].sort());
    expect(new Set(Object.values(DATASET_BY_JOB)).size).toBe(all.length);
    // scripts/ 不在 tsc 的 rootDir 裡，不能 import，直接讀檔（同 rateLimiter.test.ts）。
    const scheduled = [...readFileSync('scripts/scheduler.config.ts', 'utf-8').matchAll(/name: '([a-z-]+)', path: '\/api\/ingest-group\/([a-z-]+)'/g)];
    expect(scheduled.map((m) => m[1])).toEqual(Object.keys(INGEST_GROUPS));
    for (const m of scheduled) expect(m[1]).toBe(m[2]);
  });

  it('replays every run of a snapshot-window dataset but only the last run of the others', () => {
    expect(pickRunsToReplay('v_fund_daily_navs', [1, 2, 3])).toEqual([1, 2, 3]);
    expect(pickRunsToReplay('v_monthly_cpis', [1, 2, 3])).toEqual([3]);
  });
});

describe('bronzeRun middleware', () => {
  const call = async (path: string, body: unknown) => {
    const res = { statusCode: 200, status: vi.fn((code: number) => ((res.statusCode = code), res)), json: vi.fn(() => res) };
    const next = vi.fn();
    await bronzeRun({ path, body } as unknown as Request, res as unknown as Response, next);
    return { res, next };
  };

  it('rejects replaying a run of another dataset', async () => {
    db.ingestionRun.findUnique.mockResolvedValue({ dataset: 'v_fund_profiles', rawObjects: ['gs://b/x.csv'] });
    const { res, next } = await call('/fund-daily-nav', { replayRunId: 5 });
    expect(res.statusCode).toBe(400);
    expect(next).not.toHaveBeenCalled();
  });

  it('rejects a replayRunId that is not a positive integer', async () => {
    const { res } = await call('/fund-daily-nav', { replayRunId: '5' });
    expect(res.statusCode).toBe(400);
    expect(db.ingestionRun.findUnique).not.toHaveBeenCalled();
  });
});
