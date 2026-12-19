import { describe, it, expect, vi, beforeEach } from 'vitest';
import { latestDate, monthStart, quarterStart, recordIngestionRun } from '@/shared/ingestionRun';

const db = vi.hoisted(() => ({ ingestionRun: { create: vi.fn() } }));
vi.mock('@/adapters/prisma/index', () => ({ default: db }));

beforeEach(() => vi.clearAllMocks());

describe('data date helpers', () => {
  it('a month or quarter maps to its first day in UTC', () => {
    expect(monthStart(2026, 1).toISOString()).toBe('2026-01-01T00:00:00.000Z');
    expect(monthStart(2026, 12).toISOString()).toBe('2026-12-01T00:00:00.000Z');
    expect(quarterStart(2026, 1).toISOString()).toBe('2026-01-01T00:00:00.000Z');
    expect(quarterStart(2026, 3).toISOString()).toBe('2026-07-01T00:00:00.000Z');
    expect(quarterStart(2026, 4).toISOString()).toBe('2026-10-01T00:00:00.000Z');
  });

  it('picks the latest date, whatever the order, and skips gaps', () => {
    const months = [
      [2025, 12],
      [2026, 2],
      [2026, 1],
    ].map(([y, m]) => monthStart(y!, m!));
    expect(latestDate(months)?.toISOString()).toBe('2026-02-01T00:00:00.000Z');
    expect(latestDate([null, new Date('2023-04-01'), null, new Date('2020-05-01')])?.toISOString()).toBe('2023-04-01T00:00:00.000Z');
  });

  it('no data means no data date', () => {
    expect(latestDate([])).toBeNull();
    expect(latestDate([null, null])).toBeNull();
  });
});

describe('recordIngestionRun', () => {
  it('writes the run as given', async () => {
    const run = { dataset: 'v_monthly_cpis', status: 'success' as const, dataDate: monthStart(2026, 11), rowCount: 4408 };
    await recordIngestionRun(run);
    expect(db.ingestionRun.create).toHaveBeenCalledWith({ data: run });
  });

  it('a failed write is logged, not thrown, so the ingest result stands', async () => {
    const error = new Error('connection reset');
    db.ingestionRun.create.mockRejectedValueOnce(error);
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(recordIngestionRun({ dataset: 'v_quarterly_gdps', status: 'failed', dataDate: null, rowCount: 0 })).resolves.toBeUndefined();
    // 記成銅層寫入失敗（ERROR、固定開頭、帶 dataset），才會接到 bronze_write_failures 告警
    expect(JSON.parse(log.mock.calls[0]![0] as string)).toMatchObject({
      severity: 'ERROR',
      message: '[bronze-write-failed] v_quarterly_gdps export.ingestion_runs：connection reset',
      dataset: 'v_quarterly_gdps',
    });
    log.mockRestore();
  });
});
