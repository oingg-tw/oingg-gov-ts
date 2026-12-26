import { csvRows } from '@/shared/parseCsv';
import { parseSourceNumber, parseYmdDate } from '@/shared/parseSourceValue';

export type MedicalProductType = 'drug' | 'medical_device';

export interface MedicalProductPermitPoint {
  permitNo: string;
  productType: MedicalProductType;
  applicantName: string | null;
  applicantTaxId: string | null;
  isImported: boolean;
  issueDate: Date | null;
  expiryDate: Date;
  cancellationStatus: 'cancelled' | 'revoked' | null;
  cancellationDate: Date | null;
  cancellationReason: string | null;
  priorPermitNo: string | null;
  productNameZh: string | null;
  productNameEn: string | null;
  drugPermitKind: string | null;
  dispensingClass: string | null;
  deviceClass: number | null;
  deviceCategory: string | null;
}

const CANCELLATION: Record<string, MedicalProductPermitPoint['cancellationStatus']> = { '': null, 已註銷: 'cancelled', 已廢止: 'revoked' };

// 來源沒寫、用 * 遮住，或只寫了 4 碼（2026-12-26 有 112 列）的，都不是統編
const taxId = (raw: string, permitNo: string): string | null => {
  if (/^\d{8}$/.test(raw)) return raw;
  if (/^(\d{4}|\*{8})?$/.test(raw)) return null;
  throw new Error(`食藥署 ${permitNo}：申請商統一編號「${raw}」看不懂。`);
};

/**
 * 食藥署「全部藥品許可證」「醫療器材許可證」的 CSV。來源一個製造廠一列，同一張證會重複好幾列；
 * 我們只收證本身的欄位（同一張證的這些欄每列都一樣），所以一張證只留一列。
 */
export const parseMedicalProductPermits = (csv: string, productType: MedicalProductType): MedicalProductPermitPoint[] => {
  const isDrug = productType === 'drug';
  const rows = csvRows(csv);
  const head: string[] = (rows.next().value as string[] | undefined) ?? [];
  const column = (name: string): number => {
    const index = head.indexOf(name);
    if (index < 0) throw new Error(`食藥署許可證的檔案沒有「${name}」欄，格式可能已變更。`);
    return index;
  };
  const at = {
    permitNo: column('許可證字號'),
    status: column('註銷狀態'),
    cancelled: column('註銷日期'),
    reason: column('註銷理由'),
    expiry: column('有效日期'),
    issued: column('發證日期'),
    prior: column('舊證字號'),
    nameZh: column('中文品名'),
    nameEn: column('英文品名'),
    applicant: column('申請商名稱'),
    taxId: column('申請商統一編號'),
    kind: isDrug ? column('許可證種類') : -1, // 醫材的這一欄每列都是 09
    dispensing: isDrug ? column('藥品類別') : -1,
    deviceClass: isDrug ? -1 : column('醫療器材級數'),
    deviceCategory: isDrug ? -1 : column('醫器主類別一'),
  };

  const permits = new Map<string, MedicalProductPermitPoint>();
  for (const row of rows) {
    if (row.length !== head.length) throw new Error(`食藥署許可證有一列是 ${row.length} 欄，欄名有 ${head.length} 欄。`);
    const cell = (index: number): string => (index < 0 ? '' : row[index]!.replace(/[\s\u3000]+/g, ' ').trim());
    const permitNo = cell(at.permitNo);
    if (permits.has(permitNo)) continue;
    const date = (index: number, field: string) => parseYmdDate(cell(index).replaceAll('/', ''), `食藥署 ${permitNo} ${field}`);
    const status = CANCELLATION[cell(at.status)];
    if (status === undefined) throw new Error(`食藥署 ${permitNo}：註銷狀態「${cell(at.status)}」沒看過。`);
    // 字號的「製」是國內製造、「輸」是輸入
    const origin = /[製輸]/.exec(permitNo)?.[0];
    const expiryDate = date(at.expiry, '有效日期');
    if (!origin || !expiryDate) throw new Error(`食藥署許可證「${permitNo}」的字號沒有製／輸，或沒有有效日期。`);
    permits.set(permitNo, {
      permitNo,
      productType,
      applicantName: cell(at.applicant) || null,
      applicantTaxId: taxId(cell(at.taxId), permitNo),
      isImported: origin === '輸',
      issueDate: date(at.issued, '發證日期'),
      expiryDate,
      cancellationStatus: status,
      cancellationDate: date(at.cancelled, '註銷日期'),
      cancellationReason: cell(at.reason) || null,
      priorPermitNo: cell(at.prior) || null,
      productNameZh: cell(at.nameZh) || null,
      productNameEn: cell(at.nameEn) || null,
      drugPermitKind: cell(at.kind).replaceAll(' ', '') || null, // 來源的「製劑」中間有全形空白
      dispensingClass: cell(at.dispensing) || null,
      deviceClass: parseSourceNumber(cell(at.deviceClass), [''], `食藥署 ${permitNo} 醫療器材級數`),
      deviceCategory: cell(at.deviceCategory) || null,
    });
  }
  return [...permits.values()];
};
