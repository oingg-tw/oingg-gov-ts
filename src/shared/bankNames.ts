// 銀行名稱統一成簡稱，照數據中台的規則（oingg-data-rust crates/domain/src/financials/bank_names.rs）：去掉「股份有限公司」，
// 「國際商業銀行」「商業銀行」改成「銀行」。同一家在銀行局不同檔案裡的寫法不一樣（全名、簡稱、台／臺、匯／滙），用 SAME_BANK 接起來；
// 合併、改名前後是不同的名稱，不接。
const SAME_BANK: Record<string, string> = {
  臺灣新光銀行: '新光銀行',
  臺中銀行: '台中銀行',
  台灣土地銀行: '臺灣土地銀行',
  土地銀行: '臺灣土地銀行',
  台灣中小企業銀行: '臺灣中小企業銀行',
  上海銀行: '上海商業儲蓄銀行',
  花旗台灣銀行: '花旗(台灣)銀行',
  '匯豐(台灣)銀行': '滙豐(台灣)銀行',
  中國銀行: '中國國際商業銀行', // 這兩家去掉「國際」會變成別家
  台北銀行: '台北國際商業銀行',
  台灣樂天信用卡公司: '台灣樂天信用卡',
  美國運通公司: '台灣美國運通',
  台灣美國運通公司: '台灣美國運通',
  '台灣美國運通國際(股)公司': '台灣美國運通',
};

export const bankShortName = (raw: string): string => {
  const short = raw
    .replace(/\s/g, '') // 全形空格也算 \s
    .replaceAll('（', '(')
    .replaceAll('）', ')')
    .replace('股份有限公司', '')
    .replace('國際商業銀行', '銀行')
    .replace('商業銀行', '銀行');
  if (short === '') throw new Error('銀行名稱是空的，來源格式可能已變更。');
  return SAME_BANK[short] ?? short;
};
