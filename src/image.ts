import type { Ctx } from "./draw";
import { BLACK } from "./theme";

type Rect = [px: number, py: number, w: number, h: number];

// 読み込んだ画像。読み込みは、初めて描こうとしたときに始める
const cache = new Map<string, HTMLImageElement>();
let onLoad = (): void => {};
// 画像が読めたときに呼ぶ関数を決める(モニターの描き直しに使う)
export function whenImageLoads(f: () => void): void {
  onLoad = f;
}

// url の画像。まだ読めていないか、読めなかったら null
function picture(url: string): HTMLImageElement | null {
  let img = cache.get(url);
  if (!img) {
    img = new Image();
    // 別のサイトの画像は、相手が許可(CORS のヘッダー)を返さないと WebGL のテクスチャにできない。
    // 許可のないサイトの画像は読み込みに失敗させて、枠だけを出す
    img.crossOrigin = "anonymous";
    img.addEventListener("load", () => onLoad());
    img.src = url;
    cache.set(url, img);
  }
  return img.complete && img.naturalWidth ? img : null;
}

// 枠いっぱいに、縦横比を保ったまま、はみ出す分を切り落として描く
function cover(x: Ctx, img: HTMLImageElement, [px, py, w, h]: Rect): void {
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight),
    sw = w / s,
    sh = h / s;
  x.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, px, py, w, h);
}

// 画像がないときの枠の中身: 黒地に対角線
function cross(x: Ctx, [px, py, w, h]: Rect): void {
  x.fillStyle = BLACK;
  x.fillRect(px, py, w, h);
  x.lineWidth = 2;
  x.beginPath();
  x.moveTo(px, py);
  x.lineTo(px + w, py + h);
  x.moveTo(px + w, py);
  x.lineTo(px, py + h);
  x.stroke();
}

// url の画像を枠 rect に描く。clip に Path2D を渡すと、その形(円など)で切り抜く
export function image(x: Ctx, rect: Rect, url: string, clip?: Path2D): void {
  const frame = clip ?? new Path2D();
  if (!clip) frame.rect(...rect);
  const img = picture(url);
  x.save();
  x.clip(frame);
  if (img) cover(x, img, rect);
  else cross(x, rect);
  x.restore();
  x.lineWidth = 5;
  x.stroke(frame);
}
