import { readFile } from 'node:fs/promises';
import {
  parseEstateGiftTaxBracket,
  parseIncomeTaxByGroup,
  parsePropertyTaxRate,
  parseVillageIncome,
  type PropertyTaxType,
} from '@/domains/annualIncomeTax/parser';
import { fetchUpstream } from '@/shared/bronze';
import { OUTBOUND_USER_AGENT } from '@/shared/config';
import { monthStart } from '@/shared/ingestionRun';
import { ingestSeries } from '@/shared/ingestSeries';

// 財政資訊中心的綜所稅核定統計，一年一個檔，網址只差民國年：村里所得 103066、所得 20 分位 17935、所得淨額級距 8391、年齡 17873。
// 民國 101 年（2012）起，隔兩年的 8 月左右公布。
// 賦稅署的稅率表：遺贈稅 133609、房屋稅 135899、地價稅 136321、土地增值稅 136322、契稅 135901。賦稅署的 robots.txt 不讓程式抓 /download/，
// 稅率又幾年才改一次，所以放了一份在 repo、隨映像部署。
// 使用者 2026-12-26 定：留這一份當固定資料，不再更新、不提醒。
const FIA_FILES = 'https://www.fia.gov.tw/WEB/fia/ias';
const FIRST_ROC_YEAR = 101;
const RATE_DIRECTORY = 'data/tax';
const RATE_FILES: [PropertyTaxType, string][] = [
  ['house_tax', '135899'],
  ['land_value_tax', '136321'],
  ['land_value_increment_tax', '136322'],
  ['deed_tax', '135901'],
];
export const EXPORT_DATASET = 'v_annual_village_incomes'; // = export view 名；其他三個 view 同一次匯入寫

/** 還沒公布的年度網址是 404，回 null。 */
const loadIfPublished = async (rocYear: number, file: string): Promise<string | null> => {
  const response = await fetchUpstream(`${FIA_FILES}/ias${rocYear}/${rocYear}_${file}.csv`, 'csv', { headers: { 'User-Agent': OUTBOUND_USER_AGENT } });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`財政資訊中心 ${rocYear}_${file}.csv 下載失敗：HTTP ${response.status}`);
  return new TextDecoder().decode(response.body).replaceAll('\uFEFF', ''); // 有些年度的 BOM 夾在第一個欄名的引號裡
};
const load = async (rocYear: number, file: string): Promise<string> => {
  const csv = await loadIfPublished(rocYear, file);
  if (csv === null) throw new Error(`財政資訊中心 ${rocYear} 年的統計缺 ${rocYear}_${file}.csv。`);
  return csv;
};

const loadRates = async (file: string): Promise<string> => (await readFile(`${RATE_DIRECTORY}/${file}.csv`, 'utf8')).replace(/^\uFEFF/, '');

export const ingestAnnualIncomeTax = () =>
  ingestSeries(EXPORT_DATASET, async () => {
    const incomes = [];
    const groups = [];
    let rocYear = FIRST_ROC_YEAR;
    for (; ; rocYear++) {
      const brackets = await loadIfPublished(rocYear, '6-2');
      if (brackets === null) break;
      groups.push(...parseIncomeTaxByGroup(brackets, rocYear + 1911, 'net_income_bracket'));
      incomes.push(...parseVillageIncome(await load(rocYear, '165-9'), rocYear + 1911));
      groups.push(...parseIncomeTaxByGroup(await load(rocYear, '6-3-2'), rocYear + 1911, 'income_ventile'));
      groups.push(...parseIncomeTaxByGroup(await load(rocYear, '39'), rocYear + 1911, 'age'));
    }
    // 2026-12-26 有到民國 112 年；比那時還少就是網址或網站變了，不是還沒公布
    if (rocYear <= 112) throw new Error(`財政資訊中心綜所稅統計只找到民國 ${rocYear - 1} 年以前的檔案，網址可能變了。`);
    const rates = [];
    for (const [taxType, file] of RATE_FILES) rates.push(...parsePropertyTaxRate(await loadRates(file), taxType));
    const estateGiftBrackets = parseEstateGiftTaxBracket(await loadRates('133609'));
    return {
      tables: [
        { model: 'AnnualVillageIncome', keys: ['year', 'countyCode', 'townshipName', 'villageName'], rows: incomes },
        { model: 'AnnualIncomeTaxByGroup', keys: ['year', 'groupType', 'groupOrder'], rows: groups },
        { model: 'EstateGiftTaxBracket', keys: ['taxType', 'effectiveFrom', 'bracketOrder'], rows: estateGiftBrackets },
        { model: 'PropertyTaxRate', keys: ['taxType', 'effectiveFrom', 'itemOrder'], rows: rates },
      ],
      dates: incomes.map((p) => monthStart(p.year, 12)),
      sourceLastModified: null,
    };
  });
