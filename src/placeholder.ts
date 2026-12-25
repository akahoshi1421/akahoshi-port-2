import { BLACK, FONT } from "./theme";
import { type Ctx, ink, text } from "./draw";

// 中身が入るまでの仮置き。実際の文章と画像を入れたら消す

// 本文の仮置き線
export const bar = (x: Ctx, px: number, py: number, w: number): void => {
  x.globalAlpha = 0.45;
  x.fillRect(px, py, w, 14);
  x.globalAlpha = 1;
};

// 画像が入る枠の仮置き: 対角線と、中央に種類の名前。clip に Path2D を渡すと、その形(円など)で切り抜く
export function image(
  x: Ctx,
  [px, py, w, h]: [px: number, py: number, w: number, h: number],
  size: number,
  t = "IMAGE",
  clip?: Path2D,
): void {
  const cx = px + w / 2,
    cy = py + h / 2;
  x.save();
  if (clip) {
    x.fillStyle = BLACK;
    x.fill(clip);
    x.clip(clip);
  }
  x.lineWidth = 2;
  x.beginPath();
  x.moveTo(px, py);
  x.lineTo(px + w, py + h);
  x.moveTo(px + w, py);
  x.lineTo(px, py + h);
  x.stroke();
  x.font = `900 ${size}px ${FONT}`;
  const tw = x.measureText(t).width + size;
  x.fillStyle = BLACK;
  x.fillRect(cx - tw / 2, cy - size * 0.75, tw, size * 1.5);
  x.fillStyle = ink();
  text(x, t, cx, cy + 3, size, "center");
  x.restore();
  x.lineWidth = 5;
  if (clip) x.stroke(clip);
  else x.strokeRect(px, py, w, h);
}
