// 欄位有引號的 CSV（RFC 4180）：引號裡可以有逗號、換行和 "" 跳脫。空白列不回傳。
export const parseCsv = (text: string): string[][] => {
  const rows: string[][] = [];
  let row = [''];
  let quoted = false;
  const endRow = () => {
    if (row.length > 1 || row[0]!.trim() !== '') rows.push(row);
    row = [''];
  };
  for (let i = 0; i < text.length; i++) {
    const char = text[i]!;
    if (quoted && char === '"' && text[i + 1] === '"') row[row.length - 1] += text[i++]!;
    else if (char === '"') quoted = !quoted;
    else if (!quoted && char === ',') row.push('');
    else if (!quoted && char === '\n') endRow();
    else if (quoted || char !== '\r') row[row.length - 1] += char;
  }
  if (quoted) throw new Error('CSV 的引號沒有成對，檔案可能沒下載完整。');
  endRow();
  return rows;
};
