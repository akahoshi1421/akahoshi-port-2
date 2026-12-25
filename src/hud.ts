import * as THREE from 'three';
import { FONT, FRONT, GREEN, MAIN_HH, ORANGE, R, at, onSphere, rad } from './config';

const T = .09; // 緑の線の太さの半分(度)

// モニター球の表面に出す表示: 継ぎ目、緑の目盛り、警告のトラテープ
export function addHud(scene: THREE.Scene, anisotropy: number): void {
  const add = (obj: THREE.Object3D, order: number) => { obj.renderOrder = order; obj.frustumCulled = false; scene.add(obj); };
  const geo = (arr: number[]) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
  const flat = (color: THREE.ColorRepresentation, opacity: number) =>
    new THREE.MeshBasicMaterial({ color, opacity, transparent: true, side: THREE.DoubleSide, depthTest: false });

  // モニターの継ぎ目(球の緯線・経線)
  const seams: number[] = [];
  for (let b = -80; b <= 80; b += 10) for (let a = 0; a < 360; a += 3) seams.push(...onSphere(rad(a), rad(b)), ...onSphere(rad(a + 3), rad(b)));
  for (let a = 0; a < 360; a += 10) for (let b = -80; b < 80; b += 4) seams.push(...onSphere(rad(a), rad(b)), ...onSphere(rad(a), rad(b + 4)));
  add(new THREE.LineSegments(geo(seams), new THREE.LineBasicMaterial({ color: 0x000000, opacity: .16, transparent: true, depthTest: false })), 0);

  // 緑の線は三角形で描く。同じ形を少し太らせた黒い影を下に敷いて、白い地面の上でも読めるようにする
  const greenTris: number[] = [], shadowTris: number[] = [];
  const layers: [number[], number][] = [[shadowTris, .07], [greenTris, 0]];
  function rect(a0: number, a1: number, e0: number, e1: number, tilt = 0) {
    const n = Math.max(1, Math.ceil((a1 - a0) / 2));
    for (const [arr, pad] of layers) for (let i = 0; i < n; i++) {
      const x0 = a0 + (a1 - a0) * i / n - (i ? 0 : pad), x1 = a0 + (a1 - a0) * (i + 1) / n + (i === n - 1 ? pad : 0);
      const A = at(x0, e0 - pad, tilt), B = at(x1, e0 - pad, tilt), C = at(x1, e1 + pad, tilt), D = at(x0, e1 + pad, tilt);
      arr.push(...A, ...B, ...C, ...A, ...C, ...D);
    }
  }

  const labelMats: Record<string, THREE.MeshBasicMaterial> = {}; // 同じ文字のラベルはテクスチャを使い回す
  function label(txt: string, az: number, el: number, h: number, tilt = 0) {
    if (!labelMats[txt]) {
      const c = document.createElement('canvas'); c.width = 256; c.height = 128;
      const x = c.getContext('2d')!;
      x.font = `900 84px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
      x.lineWidth = 14; x.strokeStyle = 'rgba(0,0,0,.5)'; x.strokeText(txt, 128, 68);
      x.fillStyle = GREEN; x.fillText(txt, 128, 68);
      labelMats[txt] = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false });
    }
    const s = R * Math.tan(rad(h));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * s, s), labelMats[txt]);
    m.position.set(...at(az, el, tilt)); m.up.set(0, Math.cos(rad(tilt)), Math.sin(rad(tilt))); m.lookAt(0, 0, 0);
    add(m, 3);
  }

  // 方位の目盛り。仰角 e の輪に、tick 度ごとの目盛りと lab 度ごとの数字を置く
  function tape(e: number, tick: number, lab: number) {
    rect(-180, 180, e - T, e + T);
    const w = T / Math.cos(rad(e));
    for (let b = 0; b < 360; b += tick) {
      const az = ((b - FRONT + 540) % 360) - 180, cardinal = b % 90 === 0;
      rect(az - w, az + w, e, e + (b % lab ? .7 : cardinal ? 2.2 : 1.3));
      if (b % lab === 0) label(cardinal ? 'NESW'[b / 90] : String(b).padStart(3, '0'), az, e - (cardinal ? 2.3 : 1.6), cardinal ? 2.8 : 1.5);
    }
  }
  tape(0, 5, 10); // 水平線
  for (const e of [35, -35]) tape(e, 5, 10);
  for (const e of [70, -70]) tape(e, 15, 30); // 高いほど経線が詰まるので目盛りを間引く

  for (const e of [30, 40, 50, -30, -40, -50]) { // 相対高さの目盛り
    const t0 = e > 0 ? -.9 : 0;
    rect(-12, 12, -T, T, e);
    for (const a of [-12, 12]) { rect(a - T, a + T, t0, t0 + .9, e); label(String(e), a * 1.3, 0, 1.7, e); }
  }
  add(new THREE.Mesh(geo(shadowTris), flat(0x000000, .45)), 1);
  add(new THREE.Mesh(geo(greenTris), flat(GREEN, 1)), 2);

  // 警告のトラテープを、メインのすぐ上と下に水平に一周。HUD の表示らしく地は透かし、オレンジの斜線と上下の罫線だけにする
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d')!;
  x.fillStyle = ORANGE; x.beginPath(); x.moveTo(0, 64); x.lineTo(32, 64); x.lineTo(64, 0); x.lineTo(32, 0); x.fill();
  x.fillRect(0, 0, 64, 7); x.fillRect(0, 57, 64, 7);
  const tex = new THREE.CanvasTexture(c); tex.wrapS = THREE.RepeatWrapping; tex.anisotropy = anisotropy;
  const H = .8; // テープの太さの半分(度)
  for (const e of [1, -1].map(k => k * (THREE.MathUtils.radToDeg(MAIN_HH / R) + 2.4))) {
    const pos: number[] = [], uv: number[] = [], reps = Math.round(360 * Math.cos(rad(e)) / (4 * H));
    for (let a = -180; a < 180; a += 2) {
      const u0 = (a + 180) / 360 * reps, u1 = (a + 182) / 360 * reps;
      pos.push(...at(a, e - H), ...at(a + 2, e - H), ...at(a + 2, e + H), ...at(a, e - H), ...at(a + 2, e + H), ...at(a, e + H));
      uv.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1);
    }
    const g = geo(pos); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, transparent: true, depthTest: false })), 1);
  }
}
