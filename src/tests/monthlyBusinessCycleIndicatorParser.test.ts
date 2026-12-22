import { describe, it, expect } from 'vitest';
import { parseMonthlyBusinessCycleComponents, parseMonthlyBusinessCycleIndicator } from '@/domains/monthlyBusinessCycleIndicator/parser';

const HEADER =
  '﻿"Date","領先指標綜合指數","領先指標不含趨勢指數","同時指標綜合指數","同時指標不含趨勢指數","落後指標綜合指數","落後指標不含趨勢指數","景氣對策信號綜合分數","景氣對策信號"';

describe('parseMonthlyBusinessCycleIndicator', () => {
  it('parses a normal row into a point', () => {
    const csv = `${HEADER}\n202607,138.6250095,104.6337283,141.5038118,106.8049538,138.836105,104.7914087,41,紅`;
    expect(parseMonthlyBusinessCycleIndicator(csv)).toEqual([
      {
        year: 2026,
        month: 7,
        leadingIndexComposite: 138.6250095,
        leadingIndexDetrended: 104.6337283,
        coincidentIndexComposite: 141.5038118,
        coincidentIndexDetrended: 106.8049538,
        laggingIndexComposite: 138.836105,
        laggingIndexDetrended: 104.7914087,
        signalScore: 41,
        signalLight: '紅',
      },
    ]);
  });

  it('treats "-" as a missing value, not zero (real early-1980s rows lack the signal columns)', () => {
    const csv = `${HEADER}\n198201,12.32815587,100.3449584,13.15273358,107.0671314,13.13630837,106.9334253,-,-`;
    const points = parseMonthlyBusinessCycleIndicator(csv);
    expect(points[0]?.signalScore).toBeNull();
    expect(points[0]?.signalLight).toBeNull();
    expect(points[0]?.leadingIndexComposite).toBe(12.32815587);
  });

  it('trims a trailing space in the signal light column (real value "黃藍 " observed)', () => {
    const csv = `${HEADER}\n202601,100,100,100,100,100,100,30,黃藍 `;
    expect(parseMonthlyBusinessCycleIndicator(csv)[0]?.signalLight).toBe('黃藍');
  });

  it('throws when the header does not match (format changed)', () => {
    const csv = 'Date,SomeOtherColumn\n202607,1';
    expect(() => parseMonthlyBusinessCycleIndicator(csv)).toThrow(/表頭欄位/);
  });

  it('throws on a malformed Date field or the wrong field count', () => {
    const csv = `${HEADER}\nnot-a-date,1,2,3,4,5,6,7,紅`;
    expect(() => parseMonthlyBusinessCycleIndicator(csv)).toThrow(/無法解析的年月/);
    expect(() => parseMonthlyBusinessCycleIndicator(`${HEADER}\n202601,1,2`)).toThrow(/3 欄（預期 9）/);
  });

  it('parses multiple rows', () => {
    const csv = `${HEADER}\n202601,1,2,3,4,5,6,7,紅\n202602,11,12,13,14,15,16,17,綠`;
    const points = parseMonthlyBusinessCycleIndicator(csv);
    expect(points.map((p) => p.month)).toEqual([1, 2]);
  });
});

// 2026-11-26 那份 ZIP 的最後兩列
describe('parseMonthlyBusinessCycleComponents', () => {
  const files = {
    leading:
      '\uFEFF"Date","外銷訂單動向指數(以家數計)","貨幣總計數M1B(百萬元)","股價指數(Index1966=100)","工業及服務業受僱員工淨進入率(%)","建築物開工樓地板面積(住宅類住宅、商業辦公、工業倉儲)(千平方公尺)","名目半導體設備進口(新臺幣百萬元)"\r\n198201,,466246,536.75,-0.56,,\r\n202610,48.98,30982521,47715.26526,,1930.284,157029\r\n',
    coincident:
      '"Date","工業生產指數(Index2021=100)","電力(企業)總用電量(十億度)","製造業銷售量指數(Index2021=100)","批發、零售及餐飲業營業額(十億元)","工業及服務業加班工時(小時)","海關出口值(十億元)","機械及電機設備進口值(十億元)"\n198201,,2.22,12.32,,9.9,65.56,\n202610,151.3,,,2390.876741,,3090.54,1539.23',
    lagging:
      '"Date","失業率(%)","製造業單位產出勞動成本指數(2021=100)","五大銀行新承做放款平均利率(年息百分比)","全體金融機構放款與投資(10億元)","製造業存貨價值(千元)"\n198201,1.36,134.67,,,160443541\n202610,3.35,,2.254,68339,',
    signal:
      '"Date","貨幣總計數M1B(百萬元)","股價指數(Index1966=100)","工業生產指數(Index2021=100)","工業及服務業加班工時(小時)","海關出口值(十億元)","機械及電機設備進口值(十億元)","製造業銷售量指數(Index2021=100)","批發、零售及餐飲業營業額(十億元)"\n198201,466246,536.75,,9.9,65.56,,12.32,\n202610,30982521,47715.26526,151.3,,3090.54,1539.23,,2390.876741',
  };

  it('merges the four files into one row a month, null where not published', () => {
    const [first, last] = parseMonthlyBusinessCycleComponents(files);
    expect(first).toMatchObject({ year: 1982, month: 1, exportsBillionNtd: 65.56, industrialProductionIndex: null, manufacturingInventoriesThousandNtd: 160443541 });
    expect(last).toMatchObject({ year: 2026, month: 10, industrialProductionIndex: 151.3, exportOrderDiffusionIndex: 48.98, overtimeHours: null, unemploymentRatePercent: 3.35 });
    expect(Object.keys(last!)).toHaveLength(20);
  });
  it('accepts a new base year but not a new unit or a dropped component', () => {
    const rebased = { ...files, coincident: files.coincident.replaceAll('2021=100', '2026=100') };
    expect(parseMonthlyBusinessCycleComponents(rebased)).toHaveLength(2);
    expect(() => parseMonthlyBusinessCycleComponents({ ...files, coincident: files.coincident.replace('海關出口值(十億元)', '海關出口值(百萬元)') })).toThrow('沒看過的欄位');
    expect(() => parseMonthlyBusinessCycleComponents({ ...files, lagging: files.signal })).toThrow('少了');
  });
  it('rejects files that disagree on the same component', () => {
    expect(() => parseMonthlyBusinessCycleComponents({ ...files, signal: files.signal.replace('65.56', '65.57') })).toThrow('值不同');
  });
});
