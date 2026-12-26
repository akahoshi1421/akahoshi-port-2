// 行頭に来ると読みにくい文字。幅を越えても前の行の末尾にぶら下げる
const HANG = "、。,.)」』";

type Measure = (t: string) => number;

// 改行のない文字列 s を、幅 width に収まる行に分ける
// ponytail: 1 文字ずつ折り返すだけ(英単語の途中でも折る)。英文が増えたら、単語の切れ目で折る
function fold(s: string, width: number, measure: Measure): string[] {
  const lines = [""];
  for (const ch of s) {
    const line = lines[lines.length - 1];
    if (line && !HANG.includes(ch) && measure(line + ch) > width) lines.push(ch);
    else lines[lines.length - 1] = line + ch;
  }
  return lines;
}

// 文字列 s を、幅 width に収まる行に分ける。measure(t) は文字列 t を書いたときの幅を返す。
// s の中の改行(\n)では、幅に関係なく行を変える
export const wrap = (s: string, width: number, measure: Measure): string[] =>
  s.split("\n").flatMap((part) => fold(part, width, measure));

// 文字列 s を幅 width に収める。収まらなければ、収まるところまで末尾を削って「…」を付ける
export function fit(s: string, width: number, measure: Measure): string {
  if (measure(s) <= width) return s;
  const chars = Array.from(s);
  while (chars.length && measure(`${chars.join("")}…`) > width) chars.pop();
  return `${chars.join("")}…`;
}

// タグ 1 つ: 表示する文字と、枠の幅
export type Chip = { label: string; w: number };
// min: 枠の最小の幅、pad: 文字の左右の余白、gap: タグの間隔、limits: 段ごとの幅の上限(足りない段は最後の値)
export type ChipStyle = { min: number; pad: number; gap: number; limits: number[] };

// タグを段に並べる。枠は文字に合わせて広げ(min より狭くはしない)、段の上限に入りきらないタグは次の段へ送る。
// 1 つで段の上限を越えるタグは、文字を「…」で省略する
export function chips(names: string[], s: ChipStyle, measure: Measure): Chip[][] {
  const limit = (row: number): number => s.limits[Math.min(row, s.limits.length - 1)];
  const chip = (name: string, row: number): Chip => {
    const label = fit(name, limit(row) - s.pad * 2, measure);
    return { label, w: Math.max(s.min, measure(label) + s.pad * 2) };
  };
  const rows: Chip[][] = [[]];
  let used = 0; // いまの段で使った幅(タグと、その間隔)
  for (const name of names) {
    let c = chip(name, rows.length - 1);
    if (used && used + c.w > limit(rows.length - 1)) {
      used = 0;
      c = chip(name, rows.push([]) - 1); // 次の段の上限に合わせて作り直す
    }
    rows[rows.length - 1].push(c);
    used += c.w + s.gap;
  }
  return rows;
}
