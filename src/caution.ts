import * as THREE from "three";
import { MAIN_HH, R, at, rad } from "./core/config";
import { ORANGE } from "./theme";

const H = 0.8; // テープの太さの半分(度)

/**
 * トラテープの模様のテクスチャを作る。
 *
 * @remarks
 * HUD の表示らしく地は透かし、オレンジの斜線と上下の罫線だけにする。
 *
 * @param anisotropy - 異方性フィルタリングの強さ
 * @returns 横に繰り返すテクスチャ
 */
function stripes(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d")!;
  x.fillStyle = ORANGE;
  x.beginPath();
  x.moveTo(0, 64);
  x.lineTo(32, 64);
  x.lineTo(64, 0);
  x.lineTo(32, 0);
  x.fill();
  x.fillRect(0, 0, 64, 7);
  x.fillRect(0, 57, 64, 7);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

/**
 * 水平に一周する帯の形を作る。
 *
 * @param e - 帯の中央の仰角(度)
 * @returns 模様が横に繰り返すように UV を振った形
 */
function ring(e: number): THREE.BufferGeometry {
  const pos: number[] = [],
    uv: number[] = [],
    reps = Math.round((360 * Math.cos(rad(e))) / (4 * H));
  for (let a = -180; a < 180; a += 2) {
    const u0 = ((a + 180) / 360) * reps,
      u1 = ((a + 182) / 360) * reps,
      A = at(a, e - H),
      B = at(a + 2, e - H),
      C = at(a + 2, e + H),
      D = at(a, e + H);
    pos.push(...A, ...B, ...C, ...A, ...C, ...D);
    uv.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1);
  }
  return new THREE.BufferGeometry()
    .setAttribute("position", new THREE.Float32BufferAttribute(pos, 3))
    .setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
}

/**
 * 警告のトラテープを作る。メインモニターのすぐ上と下に、水平に一周させる。
 *
 * @param anisotropy - 異方性フィルタリングの強さ
 * @returns 上と下のテープ
 */
export function cautionTapes(anisotropy: number): THREE.Mesh[] {
  const mat = new THREE.MeshBasicMaterial({
    map: stripes(anisotropy),
    side: THREE.DoubleSide,
    transparent: true,
    depthTest: false,
  });
  const e = THREE.MathUtils.radToDeg(MAIN_HH / R) + 2.4;
  return [e, -e].map((k) => new THREE.Mesh(ring(k), mat));
}
