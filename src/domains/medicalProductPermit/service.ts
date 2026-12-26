import AdmZip from 'adm-zip';
import { fetchUpstream } from '@/shared/bronze';
import { OUTBOUND_USER_AGENT } from '@/shared/config';
import { ingestSeries } from '@/shared/ingestSeries';
import { parseMedicalProductPermits, type MedicalProductType } from '@/domains/medicalProductPermit/parser';

// 食藥署「全部藥品許可證」（data.gov.tw 9122）、「醫療器材許可證」（9576），平臺登記的 CSV 下載網址，回來的是只有一個檔的 ZIP
// （解開約 45、71 MB）。每週換檔，每次都是全部的證，含已註銷的。
const FILES: { product: MedicalProductType; url: string }[] = [
  { product: 'drug', url: 'https://data.fda.gov.tw/data/opendata/export/36/csv' },
  { product: 'medical_device', url: 'https://data.fda.gov.tw/data/opendata/export/68/csv' },
];
export const EXPORT_DATASET = 'v_medical_product_permits'; // = export view 名

const fetchCsv = async (url: string): Promise<string> => {
  const response = await fetchUpstream(url, 'zip', { headers: { 'User-Agent': OUTBOUND_USER_AGENT } });
  if (!response.ok) throw new Error(`食藥署許可證下載失敗：HTTP ${response.status}（${url}）`);
  const entries = new AdmZip(response.body).getEntries();
  if (entries.length !== 1) throw new Error(`食藥署許可證的 ZIP 裡有 ${entries.length} 個檔，原本只有一個。`);
  return new TextDecoder('utf-8').decode(entries[0]!.getData()); // 會去掉 BOM
};

export const ingestMedicalProductPermit = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const rows = [];
    for (const { product, url } of FILES) {
      const permits = parseMedicalProductPermits(await fetchCsv(url), product);
      if (permits.length === 0) throw new Error(`食藥署許可證 ${product}：來源沒有任何資料列。`);
      rows.push(...permits);
    }
    return {
      tables: [{ model: 'MedicalProductPermit', keys: ['permitNo'], rows }],
      dates: rows.flatMap((p) => p.issueDate ?? []),
      sourceLastModified: null,
    };
  });
