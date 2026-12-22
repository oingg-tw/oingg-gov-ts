import type { NextFunction, Request, Response } from 'ultimate-express';
import { forceIngestBodySchema } from '@/shared/openapiSchemas';

interface IngestResult {
  success: boolean;
  totalPoints: number;
  fetched?: number;
  skipped?: number;
  error?: string;
}

interface IngestHandlerSpec {
  takesForce: boolean; // true：同鍵覆寫，body 可帶 force；false：不收 force（整批重建，或 shared/ingestSeries.ts），不讀 body
  failed: string; // 抓取或解析失敗時 502 的 message
  done: string; // 200 的 message 開頭
  unit: string; // 筆數的單位
  logLabel: string; // 丟例外時 console.error 的前綴
}

// 匯入端點共用的 handler：排程只看狀態碼，訊息是查問題時看的。
export const ingestHandler =
  <R extends IngestResult>(ingest: (force?: boolean) => Promise<R>, { takesForce, failed, done, unit, logLabel }: IngestHandlerSpec) =>
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      let result: R;
      if (takesForce) {
        const body = forceIngestBodySchema.safeParse(req.body ?? {});
        if (!body.success) {
          return res.status(400).json({ message: 'Invalid request body.', errors: body.error.format() });
        }
        result = await ingest(body.data.force);
      } else {
        result = await ingest();
      }

      if (!result.success) {
        return res.status(502).json({ message: failed, error: result.error });
      }
      const counts = takesForce
        ? `${result.fetched} fetched, ${result.skipped} skipped (of ${result.totalPoints} ${unit} total)`
        : `${result.totalPoints} ${unit}`;
      res.status(200).json({ message: `${done}: ${counts}.`, ...result });
    } catch (error) {
      console.error(logLabel, error);
      next(error);
    }
  };
