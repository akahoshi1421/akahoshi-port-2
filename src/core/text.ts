// 行頭に来ると読みにくい文字。幅を越えても前の行の末尾にぶら下げる
const HANG = "、。,.)」』";

// 文字列 s を、幅 width に収まる行に分ける。measure(t) は文字列 t を書いたときの幅を返す
// ponytail: 1 文字ずつ折り返すだけ(英単語の途中でも折る)。英文が増えたら、単語の切れ目で折る
export function wrap(s: string, width: number, measure: (t: string) => number): string[] {
  const lines = [""];
  for (const ch of s) {
    const line = lines[lines.length - 1];
    if (line && !HANG.includes(ch) && measure(line + ch) > width) lines.push(ch);
    else lines[lines.length - 1] = line + ch;
  }
  return lines;
}
