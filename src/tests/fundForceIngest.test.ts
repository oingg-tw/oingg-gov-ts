import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ingestFundBasicInfo } from '@/domains/fundBasicInfo/service';
import { ingestFundDailyNav } from '@/domains/fundDailyNav/service';
import { ingestFundDistribution } from '@/domains/fundDistribution/service';
import { upsertRows } from '@/shared/upsertRows';

// 這三個來源只有最近 2 個交易日／當月快照／約一個月的配息基準日，force 若整表刪除，來源補不回來的歷史就沒了。
const db = vi.hoisted(() => ({
  fundDailyNav: { deleteMany: vi.fn(), createMany: vi.fn() },
  fundBasicInfo: { deleteMany: vi.fn(), createMany: vi.fn() },
  fundDistribution: { deleteMany: vi.fn(), createMany: vi.fn() },
  ingestionRun: { create: vi.fn() },
  $transaction: vi.fn(),
}));
vi.mock('@/adapters/prisma/index', () => ({ default: db }));
vi.mock('@/shared/upsertRows', () => ({ upsertRows: vi.fn(async () => ({ inserted: 1, updated: 1 })) }));
vi.mock('@/adapters/sitca/client', () => ({ fetchSitcaCsv: vi.fn(async () => ({ content: '', lastModified: null })) }));
vi.mock('@/domains/fundDailyNav/parser', () => ({
  parseFundDailyNav: () => [
    { tradeDate: new Date(Date.UTC(2026, 10, 5)), beneficiaryCode: 'A' },
    { tradeDate: new Date(Date.UTC(2026, 10, 5)), beneficiaryCode: 'B' },
    { tradeDate: new Date(Date.UTC(2026, 10, 6)), beneficiaryCode: 'A' },
  ],
}));
vi.mock('@/domains/fundDistribution/parser', () => ({
  parseFundDistribution: () => [
    { recordDate: new Date(Date.UTC(2026, 9, 30)), fundTaxId: 'A' },
    { recordDate: new Date(Date.UTC(2026, 9, 30)), fundTaxId: 'B' },
    { recordDate: new Date(Date.UTC(2026, 10, 30)), fundTaxId: 'A' },
  ],
}));
vi.mock('@/domains/fundBasicInfo/parser', () => ({
  parseFundBasicInfo: () => [
    { year: 2026, month: 9, isinCode: 'TW000001' },
    { year: 2026, month: 9, isinCode: 'TW000002' },
  ],
}));

beforeEach(() => vi.clearAllMocks());

describe('force ingest of snapshot-only SITCA sources', () => {
  // 當天就公布的約 490 支，隔天的檔裡沒有它們前一天的列，刪整天會弄丟（2026-12-24 補資料前比對發現）。
  it('fund daily NAV overwrites by key and never deletes', async () => {
    await expect(ingestFundDailyNav(true)).resolves.toMatchObject({ success: true, totalPoints: 3, fetched: 2, skipped: 1 });
    expect(upsertRows).toHaveBeenCalledWith('FundDailyNav', ['tradeDate', 'beneficiaryCode'], expect.objectContaining({ length: 3 }));
    expect(db.fundDailyNav.deleteMany).not.toHaveBeenCalled();
    expect(db.fundDailyNav.createMany).not.toHaveBeenCalled();
  });

  it('fund basic info deletes only the year-months in the file', async () => {
    await expect(ingestFundBasicInfo(true)).resolves.toMatchObject({ success: true, totalPoints: 2 });
    expect(db.fundBasicInfo.deleteMany).toHaveBeenCalledTimes(1);
    expect(db.fundBasicInfo.deleteMany).toHaveBeenCalledWith({ where: { OR: [{ year: 2026, month: 9 }] } });
  });

  it('fund distribution deletes only the record dates in the file', async () => {
    await expect(ingestFundDistribution(true)).resolves.toMatchObject({ success: true, totalPoints: 3 });
    expect(db.fundDistribution.deleteMany).toHaveBeenCalledTimes(1);
    expect(db.fundDistribution.deleteMany).toHaveBeenCalledWith({
      where: { recordDate: { in: [new Date(Date.UTC(2026, 9, 30)), new Date(Date.UTC(2026, 10, 30))] } },
    });
  });
});
