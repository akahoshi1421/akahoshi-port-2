import { MathUtils } from "three";
import { MAIN_HH, R, rad } from "./config";
import { PANEL_H, type Pt, VIEW_BOTTOM, VIEW_TOP } from "./layout";

/**
 * 画面の縦横比から、縦の画角を決める。
 *
 * @remarks
 * 基本は 56°。縦長の画面では、メインモニターの幅が収まるように広げる。
 *
 * @param aspect - 画面の縦横比(幅 ÷ 高さ)
 * @returns 縦の画角(度)
 */
export const fovFor = (aspect: number): number =>
  MathUtils.radToDeg(2 * Math.atan(Math.max(Math.tan(rad(28)), 0.34 / aspect)));

/**
 * モニターを視点の真ん中に捉える向きを求める。
 *
 * @param p - モニターの中心の位置(球面上の弧長)
 * @returns 視点の向き(ラジアン)。yaw は左右、pitch は上下
 */
export const facing = (p: { u: number; v: number }): { yaw: number; pitch: number } => ({
  yaw: -p.u / R,
  pitch: p.v / R,
});

/**
 * 開き具合を、向かう先へ 1 フレームぶん近づける。
 *
 * @param t - いまの開き具合
 * @param target - 向かう先の開き具合
 * @param still - 動きを減らす設定なら true。一気に target へ移す
 * @returns 次のフレームの開き具合
 */
export const stepOpen = (t: number, target: number, still: boolean): number =>
  still || Math.abs(target - t) < 0.002 ? target : t + (target - t) * 0.18;

/**
 * 画面上の縦のドラッグ量を、サブモニターの canvas のスクロール量にする。
 *
 * @remarks
 * サブモニターが正面にあるときの概算。
 *
 * @param dy - 縦のドラッグ量(画面上の px)。下が正
 * @param fov - 縦の画角(度)
 * @param viewH - 画面の高さ(px)
 * @returns スクロール量(canvas 上の px)。上へドラッグすると正
 */
export const dragToScroll = (dy: number, fov: number, viewH: number): number =>
  (-dy * PANEL_H * Math.tan(rad(fov / 2))) / (viewH * Math.tan(MAIN_HH / R));

// スクロールするモニターは、一番下まで送ったとき、左下の MONITOR タグが中身に重ならないだけ下を空ける
// (タグの高さは、面取り 170 + 帯の厚み 60√2 ≒ 255)
export const TAG_MARGIN = 260;
/**
 * スクロールできる最大量を求める。
 *
 * @param bottom - 中身の下端の y(canvas 上の px)
 * @returns スクロールできる最大量。下に 60 空けても収まるなら 0(スクロールなし)
 */
export const scrollMax = (bottom: number): number =>
  bottom + 60 > VIEW_BOTTOM ? bottom + TAG_MARGIN - VIEW_BOTTOM : 0;

/**
 * スクロールバーのつまみの位置と長さを求める。
 *
 * @param top - バーの上端の y
 * @param len - バーの長さ
 * @param scroll - いまのスクロール量
 * @param max - スクロールできる最大量
 * @returns つまみの [上端の y, 長さ]
 */
export function thumb(top: number, len: number, scroll: number, max: number): [number, number] {
  const size = (len * len) / (len + max);
  return [top + ((len - size) * scroll) / max, size];
}

/**
 * 多角形の中心が、サブモニターの中身が見える範囲の真ん中に来るスクロール量を求める。
 *
 * @param pts - 多角形の頂点(canvas 上の位置)
 * @param max - スクロールできる最大量
 * @returns スクロール量。まだ位置の決まっていないボタン(pts が空)なら 0
 */
export function scrollToShow(pts: Pt[], max: number): number {
  const y = pts.reduce((sum, p) => sum + p[1], 0) / pts.length;
  return pts.length ? MathUtils.clamp(y - (VIEW_TOP + VIEW_BOTTOM) / 2, 0, max) : 0;
}
