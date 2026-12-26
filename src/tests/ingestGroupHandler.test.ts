import type { Request, Response } from 'ultimate-express';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ingestGroup } from '@/shared/ingestGroupHandler';

const db = vi.hoisted(() => ({ ingestionRun: { findMany: vi.fn(), groupBy: vi.fn() } }));
vi.mock('@/adapters/prisma/index', () => ({ default: db }));
vi.mock('@/shared/ingestDatasets', () => ({ DATASET_BY_JOB: { a: 'v_a', b: 'v_b', c: 'v_c' } }));
vi.mock('@/shared/ingestGroups', () => ({ INGEST_GROUPS: { 'gov-macro-daily': ['a', 'b', 'c'] } }));

const fetchMock = vi.fn();
const reply = (ok: boolean, status = ok ? 200 : 502) => ({ ok, status, text: async () => '{"error":"上游壞了"}' });
const call = async (group: string) => {
  const res = { statusCode: 0, body: undefined as unknown, status(code: number) { this.statusCode = code; return this; }, json(body: unknown) { this.body = body; return this; } };
  await ingestGroup({ params: { group }, headers: { 'x-task-secret': 's' } } as unknown as Request, res as unknown as Response);
  return res;
};
let errors: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('fetch', fetchMock);
  vi.spyOn(console, 'log').mockImplementation(() => {});
  errors = vi.spyOn(console, 'error').mockImplementation(() => {});
  db.ingestionRun.findMany.mockResolvedValue([]);
  db.ingestionRun.groupBy.mockResolvedValue([]);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
const paths = () => fetchMock.mock.calls.map((c) => String(c[0]).split('/').at(-1));

describe('ingestGroup', () => {
  it('依序抓整組，全部成功回 200', async () => {
    fetchMock.mockResolvedValue(reply(true));
    const res = await call('gov-macro-daily');
    expect(paths()).toEqual(['a', 'b', 'c']);
    expect(fetchMock.mock.calls[0]![1].headers['X-Task-Secret']).toBe('s');
    expect(res.statusCode).toBe(200);
  });

  it('一份失敗不擋後面的，整組回 502 並列出是哪一份、為什麼', async () => {
    fetchMock.mockResolvedValueOnce(reply(true)).mockResolvedValueOnce(reply(false)).mockResolvedValueOnce(reply(true));
    const res = await call('gov-macro-daily');
    expect(paths()).toEqual(['a', 'b', 'c']);
    expect(res.statusCode).toBe(502);
    expect(res.body).toMatchObject({ succeeded: ['a', 'c'], failed: [{ job: 'b', dataset: 'v_b', error: expect.stringContaining('上游壞了') }] });
    expect(JSON.parse(errors.mock.calls.at(-1)![0] as string)).toMatchObject({ severity: 'ERROR', message: '[group-failed] gov-macro-daily：沒抓到 b' });
  });

  it('重試只補這一輪沒抓到的', async () => {
    db.ingestionRun.findMany.mockResolvedValue([{ dataset: 'v_a' }, { dataset: 'v_c' }]);
    fetchMock.mockResolvedValue(reply(true));
    const res = await call('gov-macro-daily');
    expect(paths()).toEqual(['b']);
    expect(res.body).toMatchObject({ succeeded: ['b'], skipped: ['a', 'c'] });
    const since = db.ingestionRun.findMany.mock.calls[0]![0].where.completedAt.gte as Date;
    expect(Math.round((Date.now() - since.getTime()) / 60_000)).toBe(180);
  });

  it('滿 25 分鐘不再開始新的，回失敗讓下一次接著跑', async () => {
    vi.useFakeTimers();
    fetchMock.mockImplementation(async () => {
      vi.setSystemTime(Date.now() + 26 * 60_000);
      return reply(true);
    });
    const res = await call('gov-macro-daily');
    expect(paths()).toEqual(['a']);
    expect(res.statusCode).toBe(502);
    expect(res.body).toMatchObject({ succeeded: ['a'], notRun: ['b', 'c'] });
  });

  it('週五的每日那支：超過 14 天沒成功的記 [dataset-stale]，其他日子不查', async () => {
    vi.useFakeTimers();
    fetchMock.mockResolvedValue(reply(true));
    const friday = new Date('2027-01-01T03:05:00+08:00');
    const daysAgo = (days: number) => new Date(friday.getTime() - days * 86_400_000);
    db.ingestionRun.groupBy.mockResolvedValue([
      { dataset: 'v_a', _max: { completedAt: daysAgo(7.9) } },
      { dataset: 'v_b', _max: { completedAt: daysAgo(14.9) } },
    ]);
    vi.setSystemTime(friday);
    expect((await call('gov-macro-daily')).statusCode).toBe(200);
    expect(errors.mock.calls.map((c: unknown[]) => JSON.parse(c[0] as string).message)).toEqual(['[dataset-stale] v_b：超過 14 天沒有成功', '[dataset-stale] v_c：超過 14 天沒有成功']);
    vi.setSystemTime(new Date('2027-01-02T03:05:00+08:00'));
    await call('gov-macro-daily');
    expect(db.ingestionRun.groupBy).toHaveBeenCalledTimes(1);
  });

  it('沒有的組回 404，不抓任何東西', async () => {
    expect((await call('nope')).statusCode).toBe(404);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
