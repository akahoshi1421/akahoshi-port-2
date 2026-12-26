import { type Button, type Pt, VIEW_TOP } from "./layout";

/**
 * 点が多角形の中にあるかを調べる。
 *
 * @remarks
 * 点から右へ伸ばした半直線が辺を横切る回数の偶奇で決める。
 *
 * @param pts - 多角形の頂点
 * @param x - 点の x
 * @param y - 点の y
 * @returns 点が多角形の中にあれば true
 */
export function inPolygon(pts: Pt[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i],
      [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * canvas 上の点にあるボタンを探す。
 *
 * @remarks
 * scrolls つきのボタンは中身と一緒にスクロールするので、見えている範囲でだけ、スクロール量を足して判定する。
 *
 * @param btns - モニターのボタン。重なっていれば、先に並んでいるものを返す
 * @param px - 点の x(canvas 上の px)
 * @param py - 点の y(canvas 上の px)
 * @param scroll - モニターの、いまのスクロール量
 * @returns 点にあるボタン。なければ null
 */
export const buttonAt = (btns: Button[], px: number, py: number, scroll: number): Button | null =>
  btns.find((b) =>
    b.scrolls ? py > VIEW_TOP && inPolygon(b.pts, px, py + scroll) : inPolygon(b.pts, px, py),
  ) ?? null;
