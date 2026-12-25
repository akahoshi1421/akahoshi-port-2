import { BLACK, FONT, GREEN, ORANGE } from "./theme";
import type { Pt } from "./core/layout";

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
export const text = (
  x: Ctx,
  t: string,
  px: number,
  py: number,
  size: number,
  align: CanvasTextAlign = "left",
): void => {
  x.font = `900 ${size}px ${FONT}`;
  x.textAlign = align;
  x.textBaseline = "middle";
  x.fillText(t, px, py);
};
export const stroke = (x: Ctx, pts: Pt[], w = 5): void => {
  x.lineWidth = w;
  x.beginPath();
  for (const [a, b] of pts) x.lineTo(a, b);
  x.stroke();
};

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
