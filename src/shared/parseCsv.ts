// 欄位有引號的 CSV（RFC 4180）：引號裡可以有逗號、換行和 "" 跳脫。空白列不回傳。
// 幾十 MB 的檔案用這支一列一列讀，只留要的欄位；parseCsv 會把整個檔案的每一格都留在記憶體。
export function* csvRows(text: string): Generator<string[]> {
  let row = [''];
  let quoted = false;
  const filled = () => row.length > 1 || row[0]!.trim() !== '';
  for (let i = 0; i < text.length; i++) {
    const char = text[i]!;
    if (quoted && char === '"' && text[i + 1] === '"') row[row.length - 1] += text[i++]!;
    else if (char === '"') quoted = !quoted;
    else if (!quoted && char === ',') row.push('');
    else if (!quoted && char === '\n') {
      if (filled()) yield row;
      row = [''];
    } else if (quoted || char !== '\r') row[row.length - 1] += char;
  }
  if (quoted) throw new Error('CSV 的引號沒有成對，檔案可能沒下載完整。');
  if (filled()) yield row;
}

export const parseCsv = (text: string): string[][] => [...csvRows(text)];
