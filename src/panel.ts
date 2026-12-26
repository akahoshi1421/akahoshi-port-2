import * as THREE from "three";
import { R, onCell } from "./core/config";
import type { Button } from "./core/layout";
import type { Monitor } from "./core/monitors";

export type Panel = Monitor & {
  cv: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  base: number[]; // 平らなときの頂点の x, y(球面上の弧長)
  btns: Button[];
  hover: Button | null;
  focus: Button | null; // キーボードのフォーカスがあるボタン
  max: number; // スクロールできる最大量。0 ならスクロールなし
  shown: number; // いまメッシュに反映されている開き具合。-1 = 作り直しが必要
};

// ponytail: UI は canvas に描いて球面メッシュに貼っているだけ。ボタンごとの動きや鮮明な拡大が要るなら、メッシュ + SDF テキストへ
/**
 * モニターを 1 枚作る。中身を描く canvas と、それを貼るメッシュを持つ。
 *
 * @param size - canvas の [幅, 高さ](px)
 * @param hh - モニターの高さの半分(球面上の弧長)。幅は canvas の縦横比から決まる
 * @param anisotropy - 異方性フィルタリングの強さ
 * @param draw - モニターの中身を canvas に描く関数
 * @returns 閉じた状態のモニター
 */
export function makePanel(
  [cw, ch]: [cw: number, ch: number],
  hh: number,
  anisotropy: number,
  draw: (p: Panel) => void,
): Panel {
  const cv = document.createElement("canvas");
  cv.width = cw;
  cv.height = ch;
  const hw = (hh * cw) / ch,
    g = new THREE.PlaneGeometry(2 * hw, 2 * hh, 24, 24);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), R); // 形を変えてもレイキャストが外さないように球全体にしておく
  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = anisotropy;
  const mesh = new THREE.Mesh(
    g,
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false }),
  );
  mesh.visible = false;
  mesh.frustumCulled = false;
  const p: Panel = {
    cv,
    ctx: cv.getContext("2d")!,
    tex,
    mesh,
    base: Array.from(g.attributes.position.array),
    hw,
    u: 0,
    v: 0,
    btns: [],
    hover: null,
    focus: null,
    scroll: 0,
    max: 0,
    t: 0,
    target: 0,
    shown: -1,
    dirty: false,
    get order() {
      return mesh.renderOrder;
    },
    set order(n) {
      mesh.renderOrder = n;
    },
    place(u, v) {
      p.u = u;
      p.v = v;
      p.shown = -1;
    },
    draw: () => draw(p),
  };
  return p;
}

/**
 * メッシュを、モニター球の表面の一区画の形にする。形の決め方は {@link onCell}。
 *
 * @param p - 形を作り直すモニター
 */
export function shape(p: Panel): void {
  const P = p.mesh.geometry.attributes.position,
    t = Math.max(p.t, 0.001);
  for (let i = 0; i < P.count; i++)
    P.setXYZ(i, ...onCell(p.u, p.v, p.base[3 * i], p.base[3 * i + 1], t));
  P.needsUpdate = true;
  p.shown = p.t;
}
