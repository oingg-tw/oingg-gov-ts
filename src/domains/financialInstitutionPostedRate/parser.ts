import type { FinancialInstitutionPostedRatePoint } from '@/domains/financialInstitutionPostedRate/types';
import { parseYmdDate } from '@/shared/parseSourceValue';

// 已用真實檔案核對過（2026-12-21 的檔，3,356 列、90 家）：UTF-8 with BOM、14 欄、沒有引號和欄內逗號，文字欄用全形空白補滿。
// 同一家同一個項目、存期、額度只有一列（最新報送的那筆，生效日可能是明天）。
const HEADER =
  '0資料日期,1金融機構代號,2金融機構名稱,3牌告利率項目,4牌告利率名稱,5存期起日,6存期迄日,7存期中文,8額度代碼,9額度代碼中文,10生效日期,11生效時間,12固定利率(2位整數/3位小數),13機動利率(2位整數/3位小數)';
// 這份檔整批換掉表裡的舊牌告，檔案只有一部分時不能照寫。2026-12 是 90 家；併購一年頂多少一兩家。
const MIN_INSTITUTIONS = 60;

// 民國 YYYMMDD
const parseRocDate = (raw: string, field: string): Date => {
  if (!/^\d{7}$/.test(raw)) throw new Error(`${field}：無法解析的日期「${raw}」（預期民國 YYYMMDD），來源格式可能已變更。`);
  return parseYmdDate(String(Number(raw) + 19110000), field)!;
};

// 5 碼＝2 位整數＋3 位小數（01715 → 1.715）。有幾家自己打了小數點（1716.、000.1），小數點前照樣是千分之一（同一欄上一次的值是
// 1591.，那年的房貸指標利率就是 1.591%）。00000 是沒有這種計息方式：活期存款的固定利率、只有機動利率的房貸指標都是 00000。
const parseRate = (raw: string, field: string): number | null => {
  if (raw.length !== 5 || !/^\d+\.?\d*$/.test(raw)) throw new Error(`${field}：無法解析的利率「${raw}」（預期 5 碼），來源格式可能已變更。`);
  return Number(raw) / 1000 || null;
};

export const parseFinancialInstitutionPostedRate = (csv: string): { dataDate: Date; points: FinancialInstitutionPostedRatePoint[] } => {
  const [header, ...lines] = csv.split(/\r?\n/).filter((line) => line.trim() !== '');
  if (header !== HEADER) throw new Error('央行牌告利率的表頭欄位跟預期不符，格式可能已變更。');

  const dataDates = new Set<string>();
  const points = lines.map((line): FinancialInstitutionPostedRatePoint => {
    const fields = line.split(',').map((f) => f.trim());
    if (fields.length !== 14) throw new Error(`央行牌告利率有一列是 ${fields.length} 欄（預期 14），來源格式可能已變更：「${line.slice(0, 80)}」`);
    const [dataDate, institutionCode, institutionName, rateItemCode, rateItemName, termFrom, termTo, termName, tier, , effectiveDate, , fixed, floating] =
      fields as [string, string, string, string, string, string, string, string, string, string, string, string, string, string];
    const label = `央行牌告利率 ${institutionCode} ${rateItemCode} ${termFrom}-${termTo} ${tier}`;
    if (!/^\d{7}$/.test(institutionCode) || !institutionName || !/^\d{2}$/.test(rateItemCode) || !rateItemName) {
      throw new Error(`${label}：機構或項目的代號、名稱不對，來源格式可能已變更。`);
    }
    if (![termFrom, termTo, tier].every((v) => /^\d{5}$/.test(v)) || (Number(termFrom) > 0) !== (termName !== '')) {
      throw new Error(`${label}：存期或額度代碼不對，來源格式可能已變更。`);
    }
    dataDates.add(dataDate);
    return {
      institutionCode,
      institutionName,
      rateItemCode,
      rateItemName,
      termFromDays: Number(termFrom),
      termToDays: Number(termTo),
      termName: termName.normalize('NFKC') || null, // 「１年」→「1年」
      amountTierMillionNtd: Number(tier),
      effectiveDate: parseRocDate(effectiveDate, `${label} 生效日期`),
      fixedRatePct: parseRate(fixed, `${label} 固定利率`),
      floatingRatePct: parseRate(floating, `${label} 機動利率`),
    };
  });

  if (dataDates.size !== 1) throw new Error(`央行牌告利率的資料日期有 ${dataDates.size} 個（預期 1 個），來源格式可能已變更。`);
  const institutions = new Set(points.map((p) => p.institutionCode)).size;
  if (institutions < MIN_INSTITUTIONS) throw new Error(`央行牌告利率只有 ${institutions} 家機構（預期至少 ${MIN_INSTITUTIONS}），檔案可能不完整。`);
  return { dataDate: parseRocDate([...dataDates][0]!, '央行牌告利率 資料日期'), points };
};
