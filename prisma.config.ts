import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

// CLI-only config (generate / migrate / studio). Runtime PrismaClient in
// src/adapters/prisma/index.ts sets up its own @prisma/adapter-pg adapter with DATABASE_URL (the
// Neon pooler). Migrate needs the direct (non-pooled) DIRECT_URL instead: it holds a session-level
// advisory lock, which the pooler's transaction mode does not keep.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  // seed 已移除（2026-10-07）：唯一的 seed 是 tax_industry_classification 的靜態代碼字典，
  // 隨公司產業分類整組刪除。其餘每張表都是向官方來源 ingest 來的，沒有需要 seed 的靜態參考資料。
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: env('DIRECT_URL'),
  },
});
