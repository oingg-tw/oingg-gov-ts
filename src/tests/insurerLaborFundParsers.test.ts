import { describe, it, expect } from 'vitest';
import { parseMonthlyLaborFundSectorWeight } from '@/domains/monthlyLaborFundSectorWeight/parser';
import { parseMonthlyLaborPensionFundReturn } from '@/domains/monthlyLaborPensionFundReturn/parser';
import { parseQuarterlyInsurerDispute } from '@/domains/quarterlyInsurerDispute/parser';

// 都是 2026-12-23 真實檔案的列

describe('parseQuarterlyInsurerDispute', () => {
  const file = (count: string, rate: string, row: string) => `日期(起),日期(迄),爭議對象,${count},簽單契約總件(人)數(註1),${rate}(萬分比)(註2)\r\n${row}\r\n`;
  const complaints = (row: string) => file('申訴件數', '申訴率', row);
  const cases = (row: string) => file('申請評議件數', '申請評議比率', row);
  const name = '宏泰人壽保險股份有限公司';
  it('joins the complaint and ombudsman files', () => {
    expect(
      parseQuarterlyInsurerDispute('life', complaints(`20260701,20260930,${name},108,2180537,0.49529084`), cases(`20260701,20260930,${name},105,2180537,0.48153276`))
    ).toEqual([
      {
        year: 2026,
        quarter: 3,
        insurerName: name,
        insuranceType: 'life',
        contractCount: 2180537,
        complaintCount: 108,
        complaintRatePer10k: 0.49529084,
        ombudsmanCaseCount: 105,
        ombudsmanCaseRatePer10k: 0.48153276,
      },
    ]);
  });
  it('rejects cumulative periods and files from different quarters', () => {
    const ok = `20260701,20260930,${name},108,2180537,0.4`;
    expect(() => parseQuarterlyInsurerDispute('life', complaints(`20260101,20260930,${name},108,2180537,0.4`), cases(ok))).toThrow('一整季');
    expect(() => parseQuarterlyInsurerDispute('life', complaints(ok), cases(`20260401,20260630,${name},108,2180537,0.4`))).toThrow('對不起來');
  });
});

describe('labor funds', () => {
  const RETURN_HEADER = '年月別,最近月份收益率,公告日期,備註,說明';
  it('reads the two-digit year and the announced date', () => {
    expect(parseMonthlyLaborPensionFundReturn(`${RETURN_HEADER}\r\n26-Oct,27.3564,2026/12/1,,\r\n25-Jun,-1.3971,2025/8/1,,\r\n`)).toEqual([
      { year: 2026, month: 10, ytdReturnRatePercent: 27.3564, announcementDate: new Date('2026-12-01T00:00:00Z') },
      { year: 2025, month: 6, ytdReturnRatePercent: -1.3971, announcementDate: new Date('2025-08-01T00:00:00Z') },
    ]);
  });
  it('rejects a period that does not fit its announced date', () => {
    expect(() => parseMonthlyLaborPensionFundReturn(`${RETURN_HEADER}\n10-Oct,27.3564,2026/12/1,,`)).toThrow('公告日');
    expect(() => parseMonthlyLaborPensionFundReturn(`${RETURN_HEADER}\n2026-10,27.3564,2026/12/1,,`)).toThrow('年月');
  });
  it('puts the new fund and the old fund in the right columns', () => {
    expect(parseMonthlyLaborFundSectorWeight('年月,投資類別,舊制勞工退休基金（百分比）,新制勞工退休基金（百分比）,備註\r\n2026-10,建材營造 ,0.00,0.02,\r\n')).toEqual([
      { year: 2026, month: 10, category: '建材營造', laborPensionFundWeightPercent: 0.02, laborRetirementFundWeightPercent: 0 },
    ]);
  });
});
