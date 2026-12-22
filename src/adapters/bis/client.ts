import { OUTBOUND_USER_AGENT } from '@/shared/config';
import { fetchUpstream, lastModifiedOf } from '@/shared/bronze';
import type { OpenDataCsv } from '@/adapters/openData/client';

// 國際清算銀行（BIS）的公開統計 API，不用金鑰。條款（data.bis.org/help/legal）：使用不受限制，條件是標示 BIS 為來源；
// 放進商業產品時不能因此多收使用者的錢。
export const fetchBisSeries = async (dataflow: string, key: string): Promise<OpenDataCsv> => {
  const url = `https://stats.bis.org/api/v1/data/${dataflow}/${key}/all?format=csv`;
  const response = await fetchUpstream(url, 'csv', { headers: { 'User-Agent': OUTBOUND_USER_AGENT } });
  if (!response.ok) throw new Error(`BIS 統計 API 下載失敗：HTTP ${response.status}（${dataflow}/${key}）`);
  return { content: response.body.toString('utf8').replace(/^\uFEFF/, ''), lastModified: lastModifiedOf(response) };
};
