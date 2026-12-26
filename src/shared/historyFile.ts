import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';

/** 來源現在的檔案沒有的歷史，轉好放在 data/history/（出處和轉法見 data/README.md），隨映像部署。 */
export const readHistoryCsv = async (name: string): Promise<string> => gunzipSync(await readFile(`data/history/${name}.csv.gz`)).toString('utf8');
