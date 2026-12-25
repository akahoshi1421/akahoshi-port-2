import { MathUtils } from "three";
import { MAIN_HH, R, rad } from "./config";
import { PANEL_H } from "./layout";

// 縦の画角(度)。基本は 56°。縦長の画面では、メインモニターの幅が収まるように広げる
export const fovFor = (aspect: number): number =>
  MathUtils.radToDeg(2 * Math.atan(Math.max(Math.tan(rad(28)), 0.34 / aspect)));

// 中心が弧長 (u, v) にあるモニターを、視点の真ん中に捉える向き
export const facing = (p: { u: number; v: number }): { yaw: number; pitch: number } => ({
  yaw: -p.u / R,
  pitch: p.v / R,
});

// 開き具合 t を target へ 1 フレームぶん近づける。still(動きを減らす設定)なら一気に移す
export const stepOpen = (t: number, target: number, still: boolean): number =>
  still || Math.abs(target - t) < 0.002 ? target : t + (target - t) * 0.18;

// 画面上の縦のドラッグ量 dy(px)を、サブの canvas のスクロール量にする(サブが正面にあるときの概算)
export const dragToScroll = (dy: number, fov: number, viewH: number): number =>
  (-dy * PANEL_H * Math.tan(rad(fov / 2))) / (viewH * Math.tan(MAIN_HH / R));

// スクロールバーのつまみ [上端の y, 長さ]。top と len はバーの上端と長さ
export function thumb(top: number, len: number, scroll: number, max: number): [number, number] {
  const size = (len * len) / (len + max);
  return [top + ((len - size) * scroll) / max, size];
}
