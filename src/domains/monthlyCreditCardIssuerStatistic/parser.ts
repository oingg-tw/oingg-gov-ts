import { bankShortName } from '@/shared/bankNames';
import { parseCsv } from '@/shared/parseCsv';
import { parseSourceNumber } from '@/shared/parseSourceValue';

const HEADER =
  '年,月-期底,機構類型名稱,機構名稱,流通卡數-張,有效卡數-張,本月發卡數-張,本月停卡數-張,循環信用餘額-新臺幣百萬元,本月簽帳金額-新臺幣百萬元,本月預借現金金額-新臺幣百萬元,逾期帳款比率-%,備抵呆帳提足率-%,本月轉銷呆帳金額-新臺幣百萬元,循環信用利息收入-新臺幣百萬元,簽帳手續費收入-新臺幣百萬元,預借現金手續費-新臺幣百萬元,收單特約商店家數-家';
const ISSUER_TYPES = { 本國銀行: 'domestic_bank', 信用卡公司: 'card_company' } as const;

// 2023 年 5 月以後，來源有些月份把兩家寫進同一列，每一欄的字直接接在一起：112112、0504、本國銀行信用卡公司、
// 臺灣土地銀行財團法人聯合信用卡處理中心、3453130……。前半是銀行、後半是只做收單的公司，兩家差一個月（銀行 5 月、公司 4 月；兩家在別的列缺的正好是這兩個月）。
// 那兩家公司不發卡，正常的月份除了特約商店家數以外都是 0，所以每個數字去掉最後的 0 就是銀行的，只有一個 0 是兩家都是 0；比率兩個用空白隔開。
// 特約商店家數兩家都有，接在一起分不開，記 null。
const MERGED_TYPE = '本國銀行信用卡公司';
const MERGED_ISSUER = /^(.+銀行#?)(財團法人聯合信用卡處理中心|香港商台灣環滙亞太信用卡)$/;
const MERCHANT_COUNT = 17;
const UNSPLITTABLE = '分不開';
const splitMergedRow = (row: string[]): [string[], string[]] => {
  const [years, months, , issuers, ...figures] = row as [string, string, string, string, ...string[]];
  const [, bank, company] = MERGED_ISSUER.exec(issuers) ?? [];
  const pairs = figures.map((figure) => (/\s/.test(figure.trim()) ? figure.trim().split(/\s+/) : [figure.slice(0, -1) || figure, figure.slice(-1)]));
  pairs[MERCHANT_COUNT - 4] = [UNSPLITTABLE, UNSPLITTABLE];
  if (!bank || !/^\d{6}$/.test(years) || !/^\d{4}$/.test(months) || pairs.some((pair, i) => i !== MERCHANT_COUNT - 4 && (pair.length !== 2 || Number(pair[1]) !== 0))) {
    throw new Error(`信用卡發卡機構統計：兩家寫成一列、拆不開（${row.join(',')}）。`);
  }
  return [
    [years.slice(0, 3), months.slice(0, 2), '本國銀行', bank, ...pairs.map((pair) => pair[0]!)],
    [years.slice(3), months.slice(2), '信用卡公司', company!, ...pairs.map((pair) => pair[1]!)],
  ];
};

const parseRow = (row: string[]) => {
  const [rocYear, month, type, issuer, ...figures] = row;
  const label = `信用卡發卡機構統計 ${rocYear}-${month} ${issuer}`;
  const issuerType = ISSUER_TYPES[type as keyof typeof ISSUER_TYPES];
  if (row.length !== 18 || !/^1\d{2}$/.test(rocYear ?? '') || !/^(0[1-9]|1[0-2])$/.test(month ?? '') || !issuerType) throw new Error(`${label}：這一列看不懂，來源格式可能已變更。`);
  const merchantCount = figures.pop()!;
  const n = figures.map((figure) => parseSourceNumber(figure, [], label)!);
  return {
    year: Number(rocYear) + 1911,
    month: Number(month),
    issuerName: bankShortName(issuer!.replace('#', '')), // 結尾的 # 來源沒說明；有標的都是金控旗下的銀行，大眾銀行也是 2016 年 3 月併入元大金控那個月起才有
    issuerType,
    cardsInCirculation: n[0]!,
    activeCards: n[1]!,
    cardsIssued: n[2]!,
    cardsCancelled: n[3]!,
    revolvingBalanceMillionNtd: n[4]!,
    spendingMillionNtd: n[5]!,
    cashAdvanceMillionNtd: n[6]!,
    overdueRatioPct: n[7]!,
    allowanceAdequacyRatioPct: n[8]!,
    writeOffMillionNtd: n[9]!,
    revolvingInterestIncomeMillionNtd: n[10]!,
    merchantFeeIncomeMillionNtd: n[11]!,
    cashAdvanceFeeIncomeMillionNtd: n[12]!,
    merchantCount: parseSourceNumber(merchantCount, [UNSPLITTABLE], label),
  };
};

export const parseMonthlyCreditCardIssuerStatistic = (csv: string) => {
  const [header, ...rows] = parseCsv(csv);
  if (header?.join(',') !== HEADER) throw new Error(`信用卡發卡機構統計：欄位名稱對不上（${header?.join(',')}），來源格式可能已變更。`);
  const points = new Map<string, ReturnType<typeof parseRow>>();
  for (const row of rows.flatMap((r) => (r[2] === MERGED_TYPE ? splitMergedRow(r) : [r]))) {
    const point = parseRow(row);
    const key = `${point.year}-${point.month} ${point.issuerName}`;
    const same = points.get(key);
    // 民國 104 年 2 月整個月重複了一次，內容相同的留一份
    if (same && JSON.stringify(same) !== JSON.stringify(point)) throw new Error(`信用卡發卡機構統計：${key} 有兩列、內容不同。`);
    points.set(key, point);
  }
  return [...points.values()];
};
