import { MathUtils } from 'three';

export const GREEN = '#19e06a', ORANGE = '#ff8a1e', RED = '#ff2a2a', BLACK = '#070504';
export const FONT = '"Noto Serif JP","Hiragino Mincho ProN","Yu Mincho",serif';

export const R = 133;        // モニター球の半径。大きいほどモニターが占める角度が減り、曲がりや扇形のすぼまりが弱まる
export const MAIN_HH = 42;   // モニターの高さの半分(球面上の弧長)。メインもサブも同じ
export const LAT_LIMIT = 42; // サブモニターの端が越えない緯度(度)
export const FRONT = 135;    // 正面の方位(左に E、右に S)
export const ALT = 30;       // 地面からの高さ
export const HEX = 12;       // 地面の六角形の幅

export const rad = MathUtils.degToRad;
export type Vec3 = [number, number, number];

// 視点はモニター球の中心。正面は -z、上は +y
// 球の経度 a・緯度 b(ラジアン)の点
export const onSphere = (a: number, b: number, r = R): Vec3 =>
  [r * Math.cos(b) * Math.sin(a), r * Math.sin(b), -r * Math.cos(b) * Math.cos(a)];

// 方位 az・仰角 el(度)の点。tilt は全体を上へ傾ける角度(ピッチ目盛りを大円に乗せて、まっすぐ見せるため)
export const at = (az: number, el: number, tilt = 0): Vec3 => {
  const [x, y, z] = onSphere(rad(az), rad(el));
  const c = Math.cos(rad(tilt)), s = Math.sin(rad(tilt));
  return [x, y * c - z * s, z * c + y * s];
};
