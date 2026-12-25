import { type Button, DETAIL, WORKS_BOTTOM, WORK_HEXES } from "./core/layout";
import { type Ctx, box, poly, ring, text } from "./draw";
import type { Panel } from "./panel";
import { bar, image } from "./placeholder";

// 六角形の中のタグ: 上段 3 つ、下段 2 つ
function tags(x: Ctx, cx: number, cy: number): void {
  x.lineWidth = 3;
  for (let j = 0; j < 5; j++) {
    const top = j < 3,
      tx = cx + (top ? j - 1 : j - 3.5) * 179,
      ty = cy + (top ? 95 : 169);
    x.strokeRect(tx - 82, ty, 164, 56);
    text(x, "TAG", tx, ty + 30, 30, "center");
  }
}

// ボタン b が id 番のモニターを開くボタンか
const opens = (b: Button | null, id: number): boolean => b?.i === id;

// 制作物: 六角形を 2 列で噛み合わせる。中は画像とタグ。押すと詳細モニターが開く
export function works(x: Ctx, p: Panel, isOpen: (i: number) => boolean): number {
  WORK_HEXES.forEach(({ cx, cy, pts }, i) => {
    box(x, pts);
    if (opens(p.hover, DETAIL + i) || isOpen(DETAIL + i)) {
      x.globalAlpha = 0.22; // ホバー中・開いている作品
      x.fill(poly(pts));
      x.globalAlpha = 1;
    }
    text(x, "WORK 0" + (i + 1), cx, cy - 285, 54, "center");
    image(x, [cx - 260, cy - 235, 520, 292], 44); // 画像(16:9)
    tags(x, cx, cy);
    if (opens(p.focus, DETAIL + i)) ring(x, pts);
  });
  return WORKS_BOTTOM;
}

// 作品の詳細: 画像、タグ、本文(タイトルは見出しに出す)
export function detail(x: Ctx): number {
  image(x, [140, 300, 1400, 788], 64); // 画像(16:9)
  for (let j = 0; j < 3; j++) {
    x.lineWidth = 4;
    x.strokeRect(180 + j * 250, 1130, 220, 80);
    text(x, "TAG", 290 + j * 250, 1173, 44, "center");
  }
  [1320, 1260, 1340, 1180, 1300, 1240, 1330, 900].forEach((w, i) => bar(x, 180, 1290 + i * 110, w));
  return 1290 + 7 * 110 + 14;
}
