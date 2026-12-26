import content from "./content.json";
import { DETAIL, workHexes, worksBottom } from "./core/layout";
import { type ChipStyle, chips } from "./core/text";
import { type Ctx, box, hits, prose, ring, text, tint } from "./draw";
import { image } from "./image";
import type { Panel } from "./panel";
import { FONT } from "./theme";

// タグの見た目。文字の大きさ、枠の高さと線の太さ、段の送り、あとは core/text の ChipStyle
type TagStyle = ChipStyle & { size: number; h: number; line: number; pitch: number };
// 六角形の中は 3 段まで。六角形は下ほど狭いので、段ごとに上限を狭くする
// (各段の下端での内側の幅は、上から約 664・578・493)
const HEX_TAG: TagStyle = {
  size: 30,
  h: 56,
  line: 3,
  pitch: 74,
  min: 164,
  pad: 14,
  gap: 15,
  limits: [620, 550, 470],
};
const DETAIL_TAG: TagStyle = {
  size: 44,
  h: 80,
  line: 4,
  pitch: 100,
  min: 220,
  pad: 20,
  gap: 30,
  limits: [1320],
};

// タグを段に並べて描く。top は 1 段目の上端。left は、段の幅を受けて段の左端の x を返す。
// maxRows 段より下のタグは出さない。描いた段の数を返す
function tags(
  x: Ctx,
  names: string[],
  s: TagStyle,
  [top, maxRows]: [top: number, maxRows: number],
  left: (w: number) => number,
): number {
  x.font = `900 ${s.size}px ${FONT}`; // 幅を測るため、先にフォントを決める
  x.lineWidth = s.line;
  const rows = chips(names, s, (t) => x.measureText(t).width).slice(0, maxRows);
  rows.forEach((row, r) => {
    const ty = top + r * s.pitch;
    let tx = left(row.reduce((sum, c) => sum + c.w + s.gap, -s.gap));
    for (const c of row) {
      x.strokeRect(tx, ty, c.w, s.h);
      text(x, c.label, tx + c.w / 2, ty + s.h / 2 + 2, s.size, "center");
      tx += c.w + s.gap;
    }
  });
  return rows.length;
}

// 制作物: 六角形を 2 列で噛み合わせる。中は題名・画像・タグ。押すと詳細モニターが開く
export function works(x: Ctx, p: Panel, isOpen: (i: number) => boolean): number {
  workHexes(content.works.length).forEach(({ cx, cy, pts }, i) => {
    const work = content.works[i];
    box(x, pts);
    if (hits(p.hover, DETAIL + i) || isOpen(DETAIL + i)) tint(x, pts); // ホバー中・開いている作品
    text(x, work.title, cx, cy - 285, 54, "center", 500);
    image(x, [cx - 260, cy - 235, 520, 292], work.image); // 画像(16:9)
    tags(x, work.tags, HEX_TAG, [cy + 95, 3], (w) => cx - w / 2); // 段ごとに中央へ寄せる
    if (hits(p.focus, DETAIL + i)) ring(x, pts);
  });
  return worksBottom(content.works.length);
}

// n 番の作品の詳細: 画像、タグ、本文(題名は見出しに出す)。タグの段が増えたぶん、本文は下がる
export function detail(x: Ctx, n: number): number {
  const work = content.works[n];
  image(x, [140, 300, 1400, 788], work.image); // 画像(16:9)
  const rows = tags(x, work.tags, DETAIL_TAG, [1130, Infinity], () => 180);
  return prose(x, work.text, [180, 1220 + rows * DETAIL_TAG.pitch, 1320], 52);
}
