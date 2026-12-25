import { BLACK, FONT, ORANGE } from './config';

export type Ctx = CanvasRenderingContext2D;
export type Pt = [number, number];

// いま描いているモニターの縁色。ふだんはオレンジで、層が深いモニターは withAccent で色を変えて描く
let accent = ORANGE;
export const ink = () => accent;
export function withAccent(color: string, draw: () => void): void {
  accent = color;
  try { draw(); } finally { accent = ORANGE; }
}

export const poly = (pts: Pt[]): Path2D => {
  const p = new Path2D();
  pts.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y));
  p.closePath();
  return p;
};
export const text = (x: Ctx, t: string, px: number, py: number, size: number, align: CanvasTextAlign = 'left'): void => {
  x.font = `900 ${size}px ${FONT}`; x.textAlign = align; x.textBaseline = 'middle'; x.fillText(t, px, py);
};
export const stroke = (x: Ctx, pts: Pt[], w = 5): void => {
  x.lineWidth = w; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke();
};
// 本文の仮置き線
export const bar = (x: Ctx, px: number, py: number, w: number): void => { x.globalAlpha = .45; x.fillRect(px, py, w, 14); x.globalAlpha = 1; };

// モニターの枠: 黒地に縁色の線。右上と左下を面取りして MONITOR タグを置く。中身は content() が枠の内側に描く
export function frame(x: Ctx, w: number, h: number, content: () => void): void {
  const m = 24, k = 170;
  x.clearRect(0, 0, w, h);
  const f = poly([[m, m], [w - m - k, m], [w - m, m + k], [w - m, h - m], [m + k, h - m], [m, h - m - k]]);
  x.fillStyle = 'rgba(7,5,4,.93)'; x.fill(f);
  x.save(); x.clip(f);
  x.fillStyle = x.strokeStyle = accent; content();
  x.letterSpacing = '4px';
  for (const [cx, cy, s] of [[w - m - k / 2, m + k / 2, 1], [m + k / 2, h - m - k / 2, -1]]) { // タグは中身より手前
    x.save(); x.translate(cx, cy); x.rotate(Math.PI / 4);
    x.fillStyle = accent; x.fillRect(-k * 2, s > 0 ? 0 : -60, k * 4, 60);
    x.fillStyle = BLACK; text(x, 'MONITOR', 0, s * 30 + 3, 44, 'center');
    x.restore();
  }
  x.restore();
  x.strokeStyle = accent; x.lineWidth = 7; x.stroke(f);
}

// 二重の縁を持つ枠。on のときは塗りつぶす。呼んだあとの塗り色は、枠の上に文字を書ける色になっている
export function box(x: Ctx, path: Path2D, on = false): void {
  x.save(); x.clip(path);
  x.fillStyle = on ? accent : BLACK; x.fill(path);
  if (!on) { x.lineWidth = 30; x.strokeStyle = accent; x.stroke(path); x.lineWidth = 20; x.strokeStyle = BLACK; x.stroke(path); }
  x.restore();
  x.lineWidth = 5; x.strokeStyle = accent; x.stroke(path);
  x.fillStyle = on ? BLACK : accent;
}

// 画像が入る枠の仮置き: 対角線と、中央に種類の名前。clip に Path2D を渡すと、その形(円など)で切り抜く
export function image(x: Ctx, px: number, py: number, w: number, h: number, size: number, t = 'IMAGE', clip?: Path2D): void {
  const cx = px + w / 2, cy = py + h / 2;
  x.save();
  if (clip) { x.fillStyle = BLACK; x.fill(clip); x.clip(clip); }
  stroke(x, [[px, py], [px + w, py + h]], 2); stroke(x, [[px + w, py], [px, py + h]], 2);
  x.font = `900 ${size}px ${FONT}`; const tw = x.measureText(t).width + size;
  x.fillStyle = BLACK; x.fillRect(cx - tw / 2, cy - size * .75, tw, size * 1.5);
  x.fillStyle = accent; text(x, t, cx, cy + 3, size, 'center');
  x.restore();
  x.lineWidth = 5;
  if (clip) x.stroke(clip); else x.strokeRect(px, py, w, h);
}
