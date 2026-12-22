import type { BusinessCycleFiles } from '@/adapters/ndc/client';
import type { MonthlyBusinessCycleComponentPoint, MonthlyBusinessCycleIndicatorPoint } from '@/domains/monthlyBusinessCycleIndicator/types';
import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

// 已用真實檔案核對過（2026-09-02）：UTF-8 with BOM，表頭欄位帶雙引號，資料列不帶引號、也沒有內含
// 逗號的欄位，直接用逗號分割就夠，不需要處理引號轉義。
const HEADER = 'Date,領先指標綜合指數,領先指標不含趨勢指數,同時指標綜合指數,同時指標不含趨勢指數,落後指標綜合指數,落後指標不含趨勢指數,景氣對策信號綜合分數,景氣對策信號';

// "-" 是國發會這份檔案的缺值標記（實測發現在 1980 年代初期資料裡出現，景氣對策信號綜合分數/燈號
// 那兩欄尚未開始統計的月份），跟 CBC 用同一個標記但含義互不相關，這裡各自獨立處理。景氣對策信號
// 燈號文字有時帶尾隨空白（實測驗證過 "黃藍 " 這個真實值），trim() 掉。
const parseNumericField = (raw: string): number | null => parseSourceNumber(raw, ['', '-'], '國發會景氣指標');

export const parseMonthlyBusinessCycleIndicator = (csv: string): MonthlyBusinessCycleIndicatorPoint[] => {
  // 去掉 BOM（U+FEFF），跟表頭比對用的字串才不會因為第一個欄位帶隱藏字元而永遠比對不上。
  const withoutBom = csv.replace(/^﻿/, '');
  const lines = withoutBom.split(/\r?\n/).filter((line) => line.trim() !== '');

  const headerLine = lines[0]?.replace(/"/g, '');
  if (headerLine !== HEADER) {
    throw new Error('國發會景氣指標與燈號.csv 的表頭欄位跟預期不符，格式可能已變更。');
  }

  const points: MonthlyBusinessCycleIndicatorPoint[] = [];
  for (const line of lines.slice(1)) {
    const fields = line.split(',');
    if (fields.length !== 9) throw new Error(`國發會景氣指標與燈號有一列是 ${fields.length} 欄（預期 9），來源格式可能已變更：「${line.slice(0, 80)}」`);

    const dateField = fields[0] ?? '';
    const match = dateField.match(/^(\d{4})(\d{2})$/);
    if (!match) throw new Error(`國發會景氣指標與燈號：無法解析的年月「${dateField}」（預期西元 YYYYMM），來源格式可能已變更。`);

    points.push({
      year: Number(match[1]),
      month: Number(match[2]),
      leadingIndexComposite: parseNumericField(fields[1] ?? ''),
      leadingIndexDetrended: parseNumericField(fields[2] ?? ''),
      coincidentIndexComposite: parseNumericField(fields[3] ?? ''),
      coincidentIndexDetrended: parseNumericField(fields[4] ?? ''),
      laggingIndexComposite: parseNumericField(fields[5] ?? ''),
      laggingIndexDetrended: parseNumericField(fields[6] ?? ''),
      signalScore: parseNumericField(fields[7] ?? ''),
      signalLight: (() => {
        const trimmed = (fields[8] ?? '').trim();
        return trimmed === '' || trimmed === '-' ? null : trimmed;
      })(),
    });
  }

  return points;
};

type ComponentField = Exclude<keyof MonthlyBusinessCycleComponentPoint, 'year' | 'month'>;
const BASE_YEAR = '〈基期〉'; // 指數欄的基期年會換（2021=100），換了照收；其他欄的名稱和單位要一字不差

// 欄名連單位一起對，國發會換構成項目（約五年一次）或換單位就丟錯。
const COMPONENT_FIELDS: Record<string, ComponentField> = {
  '外銷訂單動向指數(以家數計)': 'exportOrderDiffusionIndex',
  '貨幣總計數M1B(百萬元)': 'm1bAmountMillionNtd',
  '股價指數(Index1966=100)': 'avgTaiex',
  '工業及服務業受僱員工淨進入率(%)': 'netAccessionRatePercent',
  '建築物開工樓地板面積(住宅類住宅、商業辦公、工業倉儲)(千平方公尺)': 'buildingStartsFloorAreaThousandSqm',
  '名目半導體設備進口(新臺幣百萬元)': 'semiconductorEquipmentImportsMillionNtd',
  [`工業生產指數(Index${BASE_YEAR}=100)`]: 'industrialProductionIndex',
  '電力(企業)總用電量(十億度)': 'electricityConsumptionBillionKwh',
  [`製造業銷售量指數(Index${BASE_YEAR}=100)`]: 'manufacturingSalesVolumeIndex',
  '批發、零售及餐飲業營業額(十億元)': 'wholesaleRetailFoodServicesSalesBillionNtd',
  '工業及服務業加班工時(小時)': 'overtimeHours',
  '海關出口值(十億元)': 'exportsBillionNtd',
  '機械及電機設備進口值(十億元)': 'machineryElectricalImportsBillionNtd',
  '失業率(%)': 'unemploymentRatePercent',
  [`製造業單位產出勞動成本指數(${BASE_YEAR}=100)`]: 'manufacturingUnitLaborCostIndex',
  '五大銀行新承做放款平均利率(年息百分比)': 'fiveMajorBankNewLoanRatePercent',
  '全體金融機構放款與投資(10億元)': 'loansAndInvestmentsBillionNtd',
  '製造業存貨價值(千元)': 'manufacturingInventoriesThousandNtd',
};
const ALL_FIELDS = Object.values(COMPONENT_FIELDS);

// 四份檔都是一個月一列、1982-01 起（2026-12-22 用真實檔案核對過）。M1B、股價、工業生產等欄出現在不只一份，值要相同。
export const parseMonthlyBusinessCycleComponents = (
  files: Pick<BusinessCycleFiles, 'leading' | 'coincident' | 'lagging' | 'signal'>
): MonthlyBusinessCycleComponentPoint[] => {
  const months = new Map<string, MonthlyBusinessCycleComponentPoint>();
  const seen = new Set<ComponentField>();
  for (const csv of [files.leading, files.coincident, files.lagging, files.signal]) {
    const [head = [], ...rows] = parseCsv(csv.replace(/^\uFEFF/, ''));
    const fields = head.slice(1).map((name) => {
      const field = COMPONENT_FIELDS[name] ?? COMPONENT_FIELDS[name.replace(/\d{4}(?==100\))/, BASE_YEAR)];
      if (!field) throw new Error(`國發會景氣指標構成項目：沒看過的欄位「${name}」，構成項目或單位可能已變更。`);
      return field;
    });
    for (const [date = '', ...cells] of rows) {
      const [, year, month] = /^(\d{4})(0[1-9]|1[0-2])$/.exec(date) ?? [];
      if (!year || cells.length !== fields.length) throw new Error(`國發會景氣指標構成項目：無法解析的一列「${date}」，來源格式可能已變更。`);
      const point =
        months.get(date) ??
        ({ year: Number(year), month: Number(month), ...Object.fromEntries(ALL_FIELDS.map((f) => [f, null])) } as MonthlyBusinessCycleComponentPoint);
      months.set(date, point);
      fields.forEach((field, i) => {
        const value = parseNumericField(cells[i]!);
        if (seen.has(field) && point[field] !== value) throw new Error(`國發會景氣指標構成項目 ${date} ${field}：兩份檔的值不同（${point[field]}、${value}）。`);
        point[field] = value;
      });
    }
    for (const field of fields) seen.add(field);
  }
  const missing = ALL_FIELDS.filter((field) => !seen.has(field));
  if (missing.length > 0) throw new Error(`國發會景氣指標構成項目少了 ${missing.join('、')}，構成項目可能已變更。`);
  return [...months.values()];
};
