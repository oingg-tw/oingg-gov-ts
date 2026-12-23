import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber, parseYmdDate } from '@/shared/parseSourceValue';

export interface QuarterlyInsurerDisputePoint {
  year: number; // 西元年
  quarter: number; // 1-4
  insurerName: string; // 來源沒有代碼
  insuranceType: 'life' | 'non_life';
  contractCount: number; // 簽單契約總件（人）數
  complaintCount: number; // 申訴
  complaintRatePer10k: number;
  ombudsmanCaseCount: number; // 申請評議
  ombudsmanCaseRatePer10k: number;
}

const CONTRACTS = '簽單契約總件(人)數(註1)';
const COMPLAINT_HEADER = `日期(起),日期(迄),爭議對象,申訴件數,${CONTRACTS},申訴率(萬分比)(註2)`;
const OMBUDSMAN_HEADER = `日期(起),日期(迄),爭議對象,申請評議件數,${CONTRACTS},申請評議比率(萬分比)(註2)`;

const readFile = (csv: string, header: string) => {
  const [head, ...rows] = parseCsv(csv);
  if (head?.join(',') !== header) throw new Error('評議中心保險爭議統計的表頭欄位跟預期不符，格式可能已變更。');
  return rows.map((r) => {
    const label = `評議中心 ${r.slice(0, 3).join(' ')}`;
    const [from, to, insurerName = ''] = [parseYmdDate(r[0], label), parseYmdDate(r[1], label), r[2]];
    const month = from ? from.getUTCMonth() : -1;
    // 起迄剛好一季才收：要是哪天改成累計，欄位意義就變了
    if (!from || !insurerName || month % 3 !== 0 || from.getUTCDate() !== 1 || to?.getTime() !== Date.UTC(from.getUTCFullYear(), month + 3, 0)) {
      throw new Error(`${label}：期間不是一整季，或缺公司名稱，來源格式可能已變更。`);
    }
    const n = (i: number) => parseSourceNumber(r[i], [], `${label} 第 ${i + 1} 欄`)!;
    return { year: from.getUTCFullYear(), quarter: month / 3 + 1, insurerName, count: n(3), contractCount: n(4), rate: n(5) };
  });
};

// 2026-12-23 用真實檔案核對過：壽險、產險各兩個檔（申訴、申請評議），各 20 家，兩檔的公司、期間、契約數完全相同；不同就丟錯，不湊成半列。
export const parseQuarterlyInsurerDispute = (
  insuranceType: QuarterlyInsurerDisputePoint['insuranceType'],
  complaintCsv: string,
  ombudsmanCsv: string
): QuarterlyInsurerDisputePoint[] => {
  const complaints = readFile(complaintCsv, COMPLAINT_HEADER);
  const cases = new Map(readFile(ombudsmanCsv, OMBUDSMAN_HEADER).map((c) => [c.insurerName, c]));
  if (cases.size !== complaints.length) throw new Error('評議中心的申訴和申請評議兩個檔公司數不同，可能只更新了一個。');
  return complaints.map(({ year, quarter, insurerName, count, contractCount, rate }) => {
    const c = cases.get(insurerName);
    if (!c || c.year !== year || c.quarter !== quarter || c.contractCount !== contractCount) {
      throw new Error(`評議中心 ${insurerName}：申訴和申請評議兩個檔對不起來，可能只更新了一個。`);
    }
    return {
      year,
      quarter,
      insurerName,
      insuranceType,
      contractCount,
      complaintCount: count,
      complaintRatePer10k: rate,
      ombudsmanCaseCount: c.count,
      ombudsmanCaseRatePer10k: c.rate,
    };
  });
};
