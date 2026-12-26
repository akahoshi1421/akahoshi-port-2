import * as THREE from "three";
import { cautionTapes } from "./caution";
import { R, at, onSphere, rad } from "./core/config";
import { type Label, bandTris, scaleMarks } from "./core/scale";
import { FONT, GREEN } from "./theme";

/**
 * 頂点の座標の列から、形を作る。
 *
 * @param arr - 頂点の座標を x, y, z の順に並べた配列
 * @returns 形
 */
const geo = (arr: number[]) =>
  new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(arr, 3));
/**
 * 球面の表示に使う、単色のマテリアルを作る。
 *
 * @param color - 色
 * @param opacity - 不透明度(0〜1)
 * @returns マテリアル
 */
const flat = (color: THREE.ColorRepresentation, opacity: number) =>
  new THREE.MeshBasicMaterial({
    color,
    opacity,
    transparent: true,
    side: THREE.DoubleSide,
    depthTest: false,
  });

/**
 * モニターの継ぎ目(球の緯線・経線)を作る。
 *
 * @returns 継ぎ目の線
 */
function seams(): THREE.LineSegments {
  const pts: number[] = [];
  for (let b = -80; b <= 80; b += 10)
    for (let a = 0; a < 360; a += 3)
      pts.push(...onSphere(rad(a), rad(b)), ...onSphere(rad(a + 3), rad(b)));
  for (let a = 0; a < 360; a += 10)
    for (let b = -80; b < 80; b += 4)
      pts.push(...onSphere(rad(a), rad(b)), ...onSphere(rad(a), rad(b + 4)));
  const mat = new THREE.LineBasicMaterial({
    color: 0x000000,
    opacity: 0.16,
    transparent: true,
    depthTest: false,
  });
  return new THREE.LineSegments(geo(pts), mat);
}

/**
 * 緑の文字のマテリアルを作る。
 *
 * @remarks
 * 黒い縁をつけて、白い地面の上でも読めるようにする。
 *
 * @param txt - 書く文字
 * @returns 文字を描いたテクスチャを貼るマテリアル
 */
function labelMaterial(txt: string): THREE.MeshBasicMaterial {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const x = c.getContext("2d")!;
  x.font = `900 84px ${FONT}`;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.lineJoin = "round";
  x.lineWidth = 14;
  x.strokeStyle = "rgba(0,0,0,.5)";
  x.strokeText(txt, 128, 68);
  x.fillStyle = GREEN;
  x.fillText(txt, 128, 68);
  return new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(c),
    transparent: true,
    depthTest: false,
  });
}

const labelMats: Record<string, THREE.MeshBasicMaterial> = {}; // 同じ文字のラベルはテクスチャを使い回す
/**
 * 目盛りの文字を、視点に向けて球面に置く。
 *
 * @param label - 文字と、置く場所
 * @returns 文字のメッシュ
 */
function label([txt, az, el, h, tilt]: Label): THREE.Mesh {
  const s = R * Math.tan(rad(h));
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(2 * s, s),
    (labelMats[txt] ??= labelMaterial(txt)),
  );
  m.position.set(...at(az, el, tilt));
  m.up.set(0, Math.cos(rad(tilt)), Math.sin(rad(tilt)));
  m.lookAt(0, 0, 0);
  return m;
}

/**
 * モニター球の表面に出す表示(継ぎ目、緑の目盛り、警告のトラテープ)をシーンに足す。
 *
 * @param scene - 足す先のシーン
 * @param anisotropy - 異方性フィルタリングの強さ
 */
export function addHud(scene: THREE.Scene, anisotropy: number): void {
  /**
   * 重なりの順を決めて、シーンに足す。
   *
   * @param order - 重なりの順。大きいほど手前
   * @param objs - 足すもの
   */
  const add = (order: number, ...objs: THREE.Object3D[]) => {
    for (const obj of objs) {
      obj.renderOrder = order;
      obj.frustumCulled = false;
      scene.add(obj);
    }
  };
  const { bands, labels } = scaleMarks();
  /**
   * 緑の線の形を作る。
   *
   * @remarks
   * 緑の線は三角形で描く。同じ形を少し太らせた黒い影を下に敷いて、白い地面の上でも読めるようにする。
   *
   * @param pad - 線を太らせる幅(度)
   * @returns 形
   */
  const tris = (pad: number) => geo(bands.flatMap((b) => bandTris(b, pad)));
  add(0, seams());
  add(1, new THREE.Mesh(tris(0.07), flat(0x000000, 0.45)), ...cautionTapes(anisotropy));
  add(2, new THREE.Mesh(tris(0), flat(GREEN, 1)));
  add(3, ...labels.map(label));
}
