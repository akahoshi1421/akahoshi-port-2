import * as THREE from 'three';
import { R, onSphere } from './config';

// 押せる範囲。i は開閉する相手のモニターの番号。scrolls つきは中身と一緒にスクロールする
export type Button = { i: number; path: Path2D; scrolls?: boolean };

export type Panel = {
  cv: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  base: number[];  // 平らなときの頂点の x, y(球面上の弧長)
  hw: number;      // 幅の半分(球面上の弧長)
  u: number;       // 中心の位置。正面から右への弧長(経度 × R)
  v: number;       // 中心の位置。水平線から上への弧長(緯度 × R)
  btns: Button[];
  hover: Button | null;
  scroll: number;
  max: number;     // スクロールできる最大量。0 ならスクロールなし
  t: number;       // 開き具合 0..1
  target: number;  // 向かう先の開き具合。1 = 開く、0 = 閉じる
  shown: number;   // いまメッシュに反映されている開き具合。-1 = 作り直しが必要
  dirty: boolean;  // 次のフレームで描き直す
  draw: () => void;
};

// ponytail: UI は canvas に描いて球面メッシュに貼っているだけ。ボタンごとの動きや鮮明な拡大が要るなら、メッシュ + SDF テキストへ
// hh: 高さの半分(球面上の弧長)。幅は canvas の縦横比から決まる
export function makePanel(cw: number, ch: number, hh: number, anisotropy: number, draw: (p: Panel) => void): Panel {
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
  const hw = hh * cw / ch, g = new THREE.PlaneGeometry(2 * hw, 2 * hh, 24, 24);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), R); // 形を変えてもレイキャストが外さないように球全体にしておく
  const tex = new THREE.CanvasTexture(cv); tex.anisotropy = anisotropy;
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false }));
  mesh.visible = false; mesh.frustumCulled = false;
  const p: Panel = {
    cv, ctx: cv.getContext('2d')!, tex, mesh, base: Array.from(g.attributes.position.array), hw,
    u: 0, v: 0, btns: [], hover: null, scroll: 0, max: 0, t: 0, target: 0, shown: -1, dirty: false,
    draw: () => draw(p),
  };
  return p;
}

// モニター球の表面の一区画として形を作る。左右の辺は経線、上下の辺は緯線に一致する。
// 中心の緯度で幅が合うように経度の幅を決めるので、高い位置では極に向かってすぼまる扇形になる。
// 開閉は、中央の緯線から上下(経線沿い)に伸び縮みする
export function shape(p: Panel): void {
  const P = p.mesh.geometry.attributes.position, lon0 = p.u / R, lat0 = p.v / R, k = 1 / (R * Math.cos(lat0)), t = Math.max(p.t, .001);
  for (let i = 0; i < P.count; i++) P.setXYZ(i, ...onSphere(lon0 + p.base[3 * i] * k, lat0 + p.base[3 * i + 1] * t / R, R - .5));
  P.needsUpdate = true; p.shown = p.t;
}

export function place(p: Panel, u: number, v: number): void { p.u = u; p.v = v; p.shown = -1; }
