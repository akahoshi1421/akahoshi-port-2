import content from "./content.json";
import { type Button, DETAIL, workHexes, worksBottom } from "./core/layout";
import { type Ctx, box, poly, prose, ring, text } from "./draw";
import { image } from "./image";
import type { Panel } from "./panel";

// 六角形の中のタグ: 上段 3 つ、下段 2 つまで。数が少ない段は中央に寄せる
function tags(x: Ctx, cx: number, cy: number, names: string[]): void {
  x.lineWidth = 3;
  names.slice(0, 5).forEach((name, j) => {
    const top = j < 3,
      count = top ? Math.min(names.length, 3) : Math.min(names.length, 5) - 3, // この段の数
      tx = cx + ((top ? j : j - 3) - (count - 1) / 2) * 179,
      ty = cy + (top ? 95 : 169);
    x.strokeRect(tx - 82, ty, 164, 56);
    text(x, name, tx, ty + 30, 30, "center", 150);
  });
}

// ボタン b が id 番のモニターを開くボタンか
const opens = (b: Button | null, id: number): boolean => b?.i === id;

// 制作物: 六角形を 2 列で噛み合わせる。中は題名・画像・タグ。押すと詳細モニターが開く
export function works(x: Ctx, p: Panel, isOpen: (i: number) => boolean): number {
  workHexes(content.works.length).forEach(({ cx, cy, pts }, i) => {
    const work = content.works[i];
    box(x, pts);
    if (opens(p.hover, DETAIL + i) || isOpen(DETAIL + i)) {
      x.globalAlpha = 0.22; // ホバー中・開いている作品
      x.fill(poly(pts));
      x.globalAlpha = 1;
    }
    text(x, work.title, cx, cy - 285, 54, "center", 500);
    image(x, [cx - 260, cy - 235, 520, 292], work.image); // 画像(16:9)
    tags(x, cx, cy, work.tags);
    if (opens(p.focus, DETAIL + i)) ring(x, pts);
  });
  return worksBottom(content.works.length);
}

// n 番の作品の詳細: 画像、タグ(5 つまで)、本文(題名は見出しに出す)
export function detail(x: Ctx, n: number): number {
  const work = content.works[n];
  image(x, [140, 300, 1400, 788], work.image); // 画像(16:9)
  work.tags.slice(0, 5).forEach((name, j) => {
    x.lineWidth = 4;
    x.strokeRect(180 + j * 250, 1130, 220, 80);
    text(x, name, 290 + j * 250, 1173, 44, "center", 200);
  });
  return prose(x, work.text, [180, 1320, 1320], 52);
}
