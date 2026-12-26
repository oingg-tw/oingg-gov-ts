import { beforeEach, describe, expect, it, vi } from 'vitest';
import { assertTaifexFresh } from '@/adapters/taifex/client';
import { runRawContext } from '@/shared/bronze';

const count = vi.hoisted(() => vi.fn());
vi.mock('@/adapters/prisma/index', () => ({ default: { dailyUsdTwdRate: { count } } }));
const dates = [new Date('2026-12-23T00:00:00Z'), new Date('2026-12-24T00:00:00Z')];

describe('assertTaifexFresh', () => {
  beforeEach(() => count.mockReset());

  it('落後 3 個交易日以內可以，第 4 天起當失敗', async () => {
    count.mockResolvedValue(3);
    await expect(assertTaifexFresh(dates)).resolves.toBeUndefined();
    expect(count).toHaveBeenCalledWith({ where: { tradeDate: { gt: dates[1] } } });
    count.mockResolvedValue(4);
    await expect(assertTaifexFresh(dates)).rejects.toThrow('4 個交易日沒有換新資料，檔案裡最新的是 2026-12-24');
  });

  it('從銅層重跑舊檔時不檢查', async () => {
    count.mockResolvedValue(99);
    await expect(runRawContext('v_daily_futures_institutional_positions', ['gs://b/x'], () => assertTaifexFresh(dates))).resolves.toBeUndefined();
  });
});
