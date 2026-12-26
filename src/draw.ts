import { BLACK, FONT, GREEN, ORANGE, WHITE } from "./theme";
import type { Pt } from "./core/layout";
import { wrap } from "./core/text";

export type Ctx = CanvasRenderingContext2D;

// いま描いているモニターの縁色。ふだんはオレンジで、層が深いモニターは withAccent で色を変えて描く
let accent = ORANGE;
export const ink = () => accent;
export function withAccent(color: string, draw: () => void): void {
  accent = color;
  try {
    draw();
  } finally {
    accent = ORANGE;
  }
}

export const poly = (pts: Pt[]): Path2D => {
  const p = new Path2D();
  for (const [x, y] of pts) p.lineTo(x, y); // 最初の lineTo は moveTo と同じ
  p.closePath();
  return p;
};
// max を渡すと、その幅に収まるように横に詰めて書く
export const text = (
  x: Ctx,
  t: string,
  px: number,
  py: number,
  size: number,
  align: CanvasTextAlign = "left",
  max?: number,
): void => {
  x.font = `900 ${size}px ${FONT}`;
  x.textAlign = align;
  x.textBaseline = "middle";
  x.fillText(t, px, py, max);
};
// 文章を幅 w で折り返して書く。(px, py) は 1 行目の左端と、行の中央の高さ。段落のあいだは半行あける。
// 題名や見出しは縁色、本文は白。書き終えた下端の y を返す
export function prose(
  x: Ctx,
  paras: string[],
  [px, py, w]: [px: number, py: number, w: number],
  size: number,
): number {
  const lh = size * 1.7;
  x.save();
  x.fillStyle = WHITE;
  x.font = `900 ${size}px ${FONT}`;
  let y = py;
  for (const para of paras) {
    for (const line of wrap(para, w, (t) => x.measureText(t).width)) {
      text(x, line, px, y, size);
      y += lh;
    }
    y += lh / 2;
  }
  x.restore();
  return y - lh;
}
export const stroke = (x: Ctx, pts: Pt[], w = 5): void => {
  x.lineWidth = w;
  x.beginPath();
  for (const [a, b] of pts) x.lineTo(a, b);
  x.stroke();
};

// ボタン b が、番号 id のボタンか
export const hits = (b: { i: number } | null, id: number): boolean => b?.i === id;

// ホバー中のボタンや、開いている作品に重ねる薄い塗り
export function tint(x: Ctx, pts: Pt[]): void {
  x.save();
  x.globalAlpha = 0.22;
  x.fill(poly(pts));
  x.restore();
}

// キーボードのフォーカスの印。開いているボタン(縁色の塗り)の上でも見分けられるよう、縁色とは別の色の太い線にする
export function ring(x: Ctx, pts: Pt[]): void {
  x.save();
  x.strokeStyle = GREEN;
  x.lineWidth = 16;
  x.stroke(poly(pts));
  x.restore();
}

// 面取りした角に斜めに置く MONITOR タグ。s = 1 は右上、-1 は左下
function tag(x: Ctx, cx: number, cy: number, s: number, k: number): void {
  x.save();
  x.translate(cx, cy);
  x.rotate(Math.PI / 4);
  x.fillStyle = accent;
  x.fillRect(-k * 2, s > 0 ? 0 : -60, k * 4, 60);
  x.fillStyle = BLACK;
  text(x, "MONITOR", 0, s * 30 + 3, 44, "center");
  x.restore();
}

// モニターの枠: 黒地に縁色の線。右上と左下を面取りして MONITOR タグを置く。中身は content() が枠の内側に描く
export function frame(x: Ctx, w: number, h: number, content: () => void): void {
  const m = 24,
    k = 170;
  x.clearRect(0, 0, w, h);
  const f = poly([
    [m, m],
    [w - m - k, m],
    [w - m, m + k],
    [w - m, h - m],
    [m + k, h - m],
    [m, h - m - k],
  ]);
  x.fillStyle = "rgba(7,5,4,.93)";
  x.fill(f);
  x.save();
  x.clip(f);
  x.fillStyle = x.strokeStyle = accent;
  content();
  x.letterSpacing = "4px";
  tag(x, w - m - k / 2, m + k / 2, 1, k); // タグは中身より手前
  tag(x, m + k / 2, h - m - k / 2, -1, k);
  x.restore();
  x.strokeStyle = accent;
  x.lineWidth = 7;
  x.stroke(f);
}

// 二重の縁を持つ枠。on のときは塗りつぶす。呼んだあとの塗り色は、枠の上に文字を書ける色になっている
export function box(x: Ctx, pts: Pt[], on = false): void {
  const path = poly(pts);
  x.save();
  x.clip(path);
  x.fillStyle = on ? accent : BLACK;
  x.fill(path);
  if (!on) {
    x.lineWidth = 30;
    x.strokeStyle = accent;
    x.stroke(path);
    x.lineWidth = 20;
    x.strokeStyle = BLACK;
    x.stroke(path);
  }
  x.restore();
  x.lineWidth = 5;
  x.strokeStyle = accent;
  x.stroke(path);
  x.fillStyle = on ? BLACK : accent;
}
