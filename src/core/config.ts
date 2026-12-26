import { MathUtils } from "three";

export const R = 133; // モニター球の半径。大きいほどモニターが占める角度が減り、曲がりや扇形のすぼまりが弱まる
export const MAIN_HH = 42; // モニターの高さの半分(球面上の弧長)。メインもサブも同じ
export const LAT_LIMIT = 42; // サブモニターの端が越えない緯度(度)
export const FRONT = 135; // 正面の方位(左に E、右に S)

/** 度をラジアンにする。 */
export const rad = MathUtils.degToRad;
export type Vec3 = [number, number, number];

// 視点はモニター球の中心。正面は -z、上は +y

/**
 * 経度と緯度で指した、球面上の点の座標を求める。
 *
 * @param a - 経度(ラジアン)。0 が正面で、右が正
 * @param b - 緯度(ラジアン)。0 が水平で、上が正
 * @param r - 球の半径
 * @returns 点の座標 [x, y, z]
 */
export const onSphere = (a: number, b: number, r = R): Vec3 => [
  r * Math.cos(b) * Math.sin(a),
  r * Math.sin(b),
  -r * Math.cos(b) * Math.cos(a),
];

/**
 * 方位と仰角で指した、モニター球の表面の点の座標を求める。
 *
 * @param az - 方位(度)。0 が正面で、右が正
 * @param el - 仰角(度)。0 が水平で、上が正
 * @param tilt - 全体を上へ傾ける角度(度)。ピッチ目盛りを大円に乗せて、まっすぐ見せるために使う
 * @returns 点の座標 [x, y, z]
 */
export const at = (az: number, el: number, tilt = 0): Vec3 => {
  const [x, y, z] = onSphere(rad(az), rad(el));
  const c = Math.cos(rad(tilt)),
    s = Math.sin(rad(tilt));
  return [x, y * c - z * s, z * c + y * s];
};

/**
 * モニターの平らなときの位置を、モニター球の表面の点の座標に移す。
 *
 * @remarks
 * 左右の辺は経線、上下の辺は緯線に一致する。中心の緯度で幅が合うように経度の幅を決めるので、
 * 高い位置では極に向かってすぼまる扇形になる。開閉は、中央の緯線から上下(経線沿い)に伸び縮みする。
 *
 * @param u - モニターの中心の横の位置(球面上の弧長)
 * @param v - モニターの中心の縦の位置(球面上の弧長)
 * @param x - 平らなときの、モニターの中心からの横の位置
 * @param y - 平らなときの、モニターの中心からの縦の位置
 * @param t - 開き具合。0 で閉じ、1 で開ききる
 * @returns 点の座標 [x, y, z]
 */
export const onCell = (u: number, v: number, x: number, y: number, t: number): Vec3 =>
  onSphere(u / R + x / (R * Math.cos(v / R)), (v + y * t) / R, R - 0.5);
