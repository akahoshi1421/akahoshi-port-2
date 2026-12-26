import { FRONT, at, rad } from "./config";

// 緑の目盛りの中身(どこに線と文字を置くか)。描くのは hud.ts
const T = 0.09; // 線の太さの半分(度)

// 方位 a0〜a1・仰角 e0〜e1(度)の帯。tilt は全体を上へ傾ける角度
export type Band = [a0: number, a1: number, e0: number, e1: number, tilt: number];
// 文字 txt を方位 az・仰角 el に、高さ h(度)で置く
export type Label = [txt: string, az: number, el: number, h: number, tilt: number];
export type Marks = { bands: Band[]; labels: Label[] };

/**
 * 方位の目盛りの長さを決める。数字つきは長く、東西南北はさらに長い。
 *
 * @param b - 方位(度)。0 が北
 * @param lab - 文字を置く間隔(度)
 * @returns 目盛りの長さ(度)
 */
const tickLength = (b: number, lab: number) => (b % lab ? 0.7 : b % 90 ? 1.3 : 2.2);

/**
 * 方位の目盛りに添える文字を作る。東西南北は大きい文字、それ以外は 3 桁の数字にする。
 *
 * @param b - 方位(度)。0 が北
 * @param az - 文字を置く方位(度)。0 が正面
 * @param e - 目盛りの輪の仰角(度)
 * @returns 文字と、置く場所
 */
const tickLabel = (b: number, az: number, e: number): Label =>
  b % 90
    ? [String(b).padStart(3, "0"), az, e - 1.6, 1.5, 0]
    : ["NESW"[b / 90], az, e - 2.3, 2.8, 0];

/**
 * 方位の目盛りを足す。水平に一周する輪に、目盛りと文字を置く。
 *
 * @remarks
 * 正面が方位 FRONT になるように振る。
 *
 * @param m - 目盛りを足す先
 * @param e - 輪の仰角(度)
 * @param tick - 目盛りを置く間隔(度)
 * @param lab - 文字を置く間隔(度)
 */
function compass(m: Marks, e: number, tick: number, lab: number): void {
  m.bands.push([-180, 180, e - T, e + T, 0]);
  const w = T / Math.cos(rad(e));
  for (let b = 0; b < 360; b += tick) {
    const az = ((b - FRONT + 540) % 360) - 180;
    m.bands.push([az - w, az + w, e, e + tickLength(b, lab), 0]);
    if (b % lab === 0) m.labels.push(tickLabel(b, az, e));
  }
}

/**
 * 相対高さの目盛りを足す。正面の左右に渡した線と、両端の短い線と数字を置く。
 *
 * @param m - 目盛りを足す先
 * @param e - 目盛りの高さ(度)
 */
function altitude(m: Marks, e: number): void {
  const t0 = e > 0 ? -0.9 : 0;
  m.bands.push([-12, 12, -T, T, e]);
  for (const a of [-12, 12]) {
    m.bands.push([a - T, a + T, t0, t0 + 0.9, e]);
    m.labels.push([String(e), a * 1.3, 0, 1.7, e]);
  }
}

/**
 * 緑の目盛りの中身をすべて作る。
 *
 * @returns 方位の目盛り(水平線と、その上下 2 段ずつ)と、相対高さの目盛り
 */
export function scaleMarks(): Marks {
  const m: Marks = { bands: [], labels: [] };
  compass(m, 0, 5, 10); // 水平線
  for (const e of [35, -35]) compass(m, e, 5, 10);
  for (const e of [70, -70]) compass(m, e, 15, 30); // 高いほど経線が詰まるので目盛りを間引く
  for (const e of [30, 40, 50, -30, -40, -50]) altitude(m, e);
  return m;
}

/**
 * 帯を等分したときの、境目の方位を求める。両端だけ外へ広げる。
 *
 * @param a0 - 帯の左端の方位(度)
 * @param a1 - 帯の右端の方位(度)
 * @param n - 分ける数
 * @param i - 境目の番号(0 が左端、n が右端)
 * @param pad - 両端を外へ広げる幅(度)
 * @returns 境目の方位(度)
 */
const edge = (a0: number, a1: number, n: number, i: number, pad: number) =>
  a0 + ((a1 - a0) * i) / n + (i === 0 ? -pad : i === n ? pad : 0);

/**
 * 帯を、球面に沿う三角形の頂点列にする。
 *
 * @param band - 帯
 * @param pad - 帯を太らせる幅(度)。影に使う
 * @returns 三角形の頂点の座標を x, y, z の順に並べた配列
 */
export function bandTris([a0, a1, e0, e1, tilt]: Band, pad: number): number[] {
  const n = Math.max(1, Math.ceil((a1 - a0) / 2)),
    out: number[] = [];
  for (let i = 0; i < n; i++) {
    const x0 = edge(a0, a1, n, i, pad),
      x1 = edge(a0, a1, n, i + 1, pad);
    const A = at(x0, e0 - pad, tilt),
      B = at(x1, e0 - pad, tilt),
      C = at(x1, e1 + pad, tilt),
      D = at(x0, e1 + pad, tilt);
    out.push(...A, ...B, ...C, ...A, ...C, ...D);
  }
  return out;
}
