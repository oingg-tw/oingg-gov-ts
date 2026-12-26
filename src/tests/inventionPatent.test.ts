import { afterEach, describe, it, expect, vi } from 'vitest';

const { fetchUpstream } = vi.hoisted(() => ({ fetchUpstream: vi.fn() }));
vi.mock('@/shared/bronze', () => ({ fetchUpstream }));

import { fetchInventionPatents, type TipoPatent } from '@/adapters/tipo/client';
import { parseInventionPatents } from '@/domains/inventionPatent/parser';
import { parseInventionPatentTransfers } from '@/domains/inventionPatentTransfer/parser';

// 結構照 2026-12-26 的真實回應，姓名是編的
const patent = (over: { publishNo?: string; licenceDate?: string | null; patentNo?: string | null; publishDate?: string; applicants?: [string | null, string][] } = {}): TipoPatent => ({
  'publication-reference': { 'notice-date': '2005/12/01', 'publish-no': over.publishNo ?? 'I467395', 'publish-date': over.publishDate ?? '2015/01/01' },
  'application-reference': { 'appl-no': '093115631', 'appl-date': '2004/05/31' },
  'patent-title': { 'patent-name-chinese': '文字輸入方法' },
  'patent-right': { 'patent-no': over.patentNo === undefined ? 'I467395' : over.patentNo, 'licence-date': over.licenceDate === undefined ? '2015/01/01' : over.licenceDate },
  parties: {
    applicants: (over.applicants ?? [['測試股份有限公司', 'TW']]).map(([name, country], i) => ({ '-sequence': i + 1, 'chinese-name': name, 'english-country': country })),
  },
  'classification-ipc': [
    { '-sequence': 2, 'ipc-full': 'G06F3/02' },
    { '-sequence': 1, 'ipc-full': 'G06F17/30' },
  ],
});
const names = (...applicants: string[]) => parseInventionPatents([patent({ applicants: applicants.map((name) => [name, 'TW']) })])[0]!.applicantNames;

describe('parseInventionPatents', () => {
  it('keeps every applicant in the source order and replaces natural persons', () => {
    const points = parseInventionPatents([patent({ applicants: [['王小明', 'TW'], ['財團法人測試研究院', 'TW'], ['測試公司', 'US'], [null, 'JP']] })]);
    expect(points).toEqual([
      {
        publicationNo: 'I467395',
        patentNo: 'I467395',
        applicationNo: '093115631',
        patentTitle: '文字輸入方法',
        applicantNames: ['個人', '財團法人測試研究院', '測試公司', null],
        applicantCountryCodes: ['TW', 'TW', 'US', 'JP'],
        ipcCodes: ['G06F17/30', 'G06F3/02'],
        applicationDate: new Date('2004-05-31'),
        earlyPublicationDate: new Date('2005-12-01'),
        announcementDate: new Date('2015-01-01'),
        certificateDate: new Date('2015-01-01'),
      },
    ]);
  });
  it('treats short names ending like an organisation as persons', () => {
    expect(names('陳德行', '王大社', '約翰‧史密斯', '測試製藥廠', '國立測試大學')).toEqual(['個人', '個人', '個人', '測試製藥廠', '國立測試大學']);
  });
  it('accepts old patents without a certificate number or applicants', () => {
    expect(parseInventionPatents([patent({ publishNo: '081280', patentNo: null, licenceDate: null, applicants: [] })])).toMatchObject([
      { publicationNo: '081280', patentNo: null, certificateDate: null, applicantNames: [] },
    ]);
  });
  it('rejects a missing announcement date', () => {
    expect(() => parseInventionPatents([patent({ publishDate: '' })])).toThrow('公告日');
  });
});

describe('parseInventionPatentTransfers', () => {
  const party = <K extends string>(key: K, ...names: (string | null)[]) => names.map((name, i) => ({ '-sequence': i + 1, [key]: name }) as { '-sequence': number } & Record<K, string | null>);
  it('keeps one row per transfer and replaces natural persons', () => {
    const alteration = [
      { '-sequence': 1, 'alteration-id1s': party('alteration-name1', '甲公司', '王小明'), 'alteration-id2s': party('alteration-name2', '乙公司') },
      { '-sequence': 2, 'alteration-id1s': party('alteration-name1', '乙公司'), 'alteration-id2s': party('alteration-name2', null) },
    ];
    expect(parseInventionPatentTransfers([{ 'appl-no': '093119022', alteration }])).toEqual([
      { applicationNo: '093119022', transferSequence: 1, transferorNames: ['甲公司', '個人'], transfereeNames: ['乙公司'] },
      { applicationNo: '093119022', transferSequence: 2, transferorNames: ['乙公司'], transfereeNames: [null] },
    ]);
    expect(() => parseInventionPatentTransfers([{ 'appl-no': '093119022', alteration: [] }])).toThrow('093119022');
  });
});

describe('fetchInventionPatents', () => {
  afterEach(() => fetchUpstream.mockReset());
  const respond = (body: object, ok = true) => fetchUpstream.mockResolvedValueOnce({ ok, status: ok ? 200 : 503, body: Buffer.from(JSON.stringify(body)) });
  const page = (total: number, patents: TipoPatent[]) => ({ status: 'ok', message: '', 'total-count': total, 'tw-patent-rightsI': { patentcontent: patents } });
  const run = async () => {
    const got: TipoPatent[] = [];
    await fetchInventionPatents('2015/01/01', '2015/01/31', (p) => got.push(...p));
    return got.length;
  };

  it('pages until the reported total is reached', async () => {
    respond(page(3, [patent(), patent()]));
    respond(page(3, [patent()]));
    expect(await run()).toBe(3);
    expect(fetchUpstream.mock.calls.map(([url]) => new URL(url).searchParams.get('skip'))).toEqual(['0', '2']);
  });
  it('accepts an empty period', async () => {
    respond({ status: 'ok', message: '', 'total-count': 0 });
    expect(await run()).toBe(0);
  });
  it('fails when the source stops early or answers with an error', async () => {
    respond(page(3, [patent()]));
    respond(page(3, []));
    await expect(run()).rejects.toThrow('收到 1 件就沒了');
    respond({ status: 'error', message: 'token 無效' });
    await expect(run()).rejects.toThrow('token 無效');
    respond({}, false);
    await expect(run()).rejects.toThrow('HTTP 503');
  });
});
