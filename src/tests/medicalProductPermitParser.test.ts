import { describe, it, expect } from 'vitest';
import { parseMedicalProductPermits } from '@/domains/medicalProductPermit/parser';
import { csvRows, parseCsv } from '@/shared/parseCsv';

const DRUG_HEAD = '許可證字號,註銷狀態,註銷日期,註銷理由,有效日期,發證日期,許可證種類,舊證字號,中文品名,英文品名,藥品類別,申請商名稱,申請商統一編號,製造商名稱'.split(',');
const DRUG = {
  許可證字號: '衛署藥製字第000001號',
  註銷狀態: '',
  註銷日期: '',
  註銷理由: '',
  有效日期: '2030/01/31',
  發證日期: '1985/02/28',
  許可證種類: '製　劑',
  舊證字號: '',
  中文品名: '測試錠,五毫克',
  英文品名: 'TEST',
  藥品類別: '成藥',
  申請商名稱: '測試藥廠股份有限公司',
  申請商統一編號: '01234567',
  製造商名稱: 'A',
};
const file = (head: string[], ...rows: Record<string, string>[]) =>
  [head, ...rows.map((r) => head.map((h) => r[h] ?? ''))].map((r) => r.map((c) => `"${c.replaceAll('"', '""')}"`).join(',')).join('\r\n');

describe('parseMedicalProductPermits', () => {
  it('keeps one row per permit when the source repeats it per manufacturer', () => {
    const cancelled = { ...DRUG, 許可證字號: '衛署藥輸字第000002號', 註銷狀態: '已註銷', 註銷日期: '2001/12/30', 註銷理由: '自請註銷' };
    const points = parseMedicalProductPermits(file(DRUG_HEAD, DRUG, { ...DRUG, 製造商名稱: 'B' }, cancelled), 'drug');
    expect(points).toHaveLength(2);
    expect(points[0]).toEqual({
      permitNo: '衛署藥製字第000001號',
      productType: 'drug',
      applicantName: '測試藥廠股份有限公司',
      applicantTaxId: '01234567',
      isImported: false,
      issueDate: new Date('1985-02-28'),
      expiryDate: new Date('2030-01-31'),
      cancellationStatus: null,
      cancellationDate: null,
      cancellationReason: null,
      priorPermitNo: null,
      productNameZh: '測試錠,五毫克',
      productNameEn: 'TEST',
      drugPermitKind: '製劑',
      dispensingClass: '成藥',
      deviceClass: null,
      deviceCategory: null,
    });
    expect(points[1]).toMatchObject({ isImported: true, cancellationStatus: 'cancelled', cancellationDate: new Date('2001-12-30'), cancellationReason: '自請註銷' });
  });
  it('reads device class and category', () => {
    const head = [...DRUG_HEAD.filter((h) => h !== '藥品類別' && h !== '許可證種類'), '醫療器材級數', '醫器主類別一'];
    const device = { ...DRUG, 許可證字號: '衛部醫器輸壹字第000001號', 醫療器材級數: '1', 醫器主類別一: 'F 牙科學' };
    expect(parseMedicalProductPermits(file(head, device), 'medical_device')).toMatchObject([{ deviceClass: 1, deviceCategory: 'F 牙科學', drugPermitKind: null, isImported: true }]);
    expect(parseMedicalProductPermits(file(head, { ...device, 醫療器材級數: '' }), 'medical_device')).toMatchObject([{ deviceClass: null }]);
  });
  it('treats masked and four-digit tax IDs as missing, and rejects anything else', () => {
    const read = (id: string) => parseMedicalProductPermits(file(DRUG_HEAD, { ...DRUG, 申請商統一編號: id }), 'drug')[0]!.applicantTaxId;
    expect([read(''), read('********'), read('4542'), read('12345678 ')]).toEqual([null, null, null, '12345678']);
    expect(() => read('1234567')).toThrow('統一編號');
  });
  it('rejects unknown statuses, broken dates and missing columns', () => {
    expect(() => parseMedicalProductPermits(file(DRUG_HEAD, { ...DRUG, 註銷狀態: '暫停' }), 'drug')).toThrow('沒看過');
    expect(() => parseMedicalProductPermits(file(DRUG_HEAD, { ...DRUG, 發證日期: '74/02/28' }), 'drug')).toThrow('無法解析的日期');
    expect(() => parseMedicalProductPermits(file(DRUG_HEAD, { ...DRUG, 許可證字號: '第1號' }), 'drug')).toThrow('沒有製／輸');
    expect(() => parseMedicalProductPermits(file(DRUG_HEAD.slice(1), DRUG), 'drug')).toThrow('許可證字號');
  });
});

describe('csvRows', () => {
  it('yields the same rows as parseCsv, one at a time', () => {
    const text = 'a,b\r\n"1,\n""x""",2\r\n\r\n3,4';
    const rows = csvRows(text);
    expect(rows.next().value).toEqual(['a', 'b']);
    expect([...rows]).toEqual([['1,\n"x"', '2'], ['3', '4']]);
    expect(parseCsv(text)).toHaveLength(3);
    expect(() => [...csvRows('a\n"b')]).toThrow('引號');
  });
});
