import { describe, it, expect, vi } from 'vitest';
import { createManyChunked } from '@/shared/createManyChunked';

// 基金淨值和 CPI 細項靠這支分批寫入；切錯會少寫或重寫，所以每一列都要剛好送出一次、照原本的順序。
const recorder = () => {
  const batches: number[][] = [];
  const create = vi.fn(async (rows: number[]) => {
    batches.push(rows);
    return { count: rows.length };
  });
  return { batches, create };
};
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

describe('createManyChunked', () => {
  it('sends every row exactly once, in order, at most chunkSize per call', async () => {
    const { batches, create } = recorder();
    const count = await createManyChunked(create, range(1201), 500);
    expect(batches.map((b) => b.length)).toEqual([500, 500, 201]);
    expect(batches.flat()).toEqual(range(1201));
    expect(count).toBe(1201);
  });

  it('a total that is an exact multiple leaves no empty last call', async () => {
    const { batches, create } = recorder();
    await createManyChunked(create, range(1000), 500);
    expect(batches.map((b) => b.length)).toEqual([500, 500]);
  });

  it('no rows means no call', async () => {
    const { create } = recorder();
    expect(await createManyChunked(create, [])).toBe(0);
    expect(create).not.toHaveBeenCalled();
  });

  it('returns what the database reports, not the rows sent (skipDuplicates)', async () => {
    const create = vi.fn(async (rows: number[]) => ({ count: rows.length - 1 }));
    expect(await createManyChunked(create, range(1200), 500)).toBe(1197);
  });

  it('defaults to 500 rows per call', async () => {
    const { batches, create } = recorder();
    await createManyChunked(create, range(501));
    expect(batches.map((b) => b.length)).toEqual([500, 1]);
  });
});
