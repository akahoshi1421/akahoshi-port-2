import type { Ctx } from "./draw";
import { BLACK } from "./theme";

type Rect = [px: number, py: number, w: number, h: number];

// 読み込んだ画像。読み込みは、初めて描こうとしたときに始める
const cache = new Map<string, HTMLImageElement>();
let onLoad = (): void => {};
/**
 * 画像が読めたときに呼ぶ関数を決める。モニターの描き直しに使う。
 *
 * @param f - 画像が 1 枚読めるたびに呼ぶ関数
 */
export function whenImageLoads(f: () => void): void {
  onLoad = f;
}

/**
 * 画像を得る。初めての URL なら、読み込みを始める。
 *
 * @param url - 画像の URL
 * @returns 読めた画像。まだ読めていないか、読めなかったら null
 */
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

/**
 * 画像を枠いっぱいに描く。縦横比を保ち、はみ出す分は切り落とす。
 *
 * @param x - 描く先
 * @param img - 描く画像
 * @param rect - 枠の [左端の x, 上端の y, 幅, 高さ]
 */
function cover(x: Ctx, img: HTMLImageElement, [px, py, w, h]: Rect): void {
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight),
    sw = w / s,
    sh = h / s;
  x.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, px, py, w, h);
}

/**
 * 画像がないときの枠の中身(黒地に対角線)を描く。
 *
 * @param x - 描く先
 * @param rect - 枠の [左端の x, 上端の y, 幅, 高さ]
 */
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

/**
 * 画像を枠に描き、枠の線を引く。画像が読めていなければ、黒地に対角線を描く。
 *
 * @param x - 描く先
 * @param rect - 枠の [左端の x, 上端の y, 幅, 高さ]
 * @param url - 画像の URL
 * @param clip - 渡すと、枠の代わりにその形(円など)で切り抜く
 */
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
