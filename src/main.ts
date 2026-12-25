import * as THREE from 'three';
import { LAT_LIMIT, MAIN_HH, R, rad } from './config';
import { DETAIL, MAIN_BUTTONS, MAIN_W, PANEL_H, SUB_W, VIEW_TOP, WORKS, drawMain, drawSub, subButtons } from './content';
import { addHud } from './hud';
import { type Button, type Panel, makePanel, place, shape } from './panel';
import { addWorld } from './world';

// 色は sRGB の値をそのまま出す(シェーダーと canvas テクスチャで色がずれないように)。色を作る前に切り替える
THREE.ColorManagement.enabled = false;
function createRenderer(): THREE.WebGLRenderer {
  try { return new THREE.WebGLRenderer({ antialias: true }); }
  catch (e) { document.body.innerHTML = '<div id="err">WebGL が使えないため表示できません。</div>'; throw e; }
}
const renderer = createRenderer();
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const el = renderer.domElement;
el.setAttribute('role', 'img');
el.setAttribute('aria-label', '全天周囲モニター風のポートフォリオ トップページ');
document.body.append(el);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(56, 1, 0.5, 200000);
camera.rotation.order = 'YXZ';

// canvas に描く文字のフォントを待つ(読めなくても代替フォントで続行)。
// 日本語フォントは文字ごとに分割配信されるので、使う文字を渡して読み込む
// ponytail: 使う文字を手で並べている。本文が入ったら、中身のデータから文字を集める
await Promise.race([
  document.fonts.load('900 80px "Noto Serif JP"', 'HIROKI AKAHOSHI MONITOR 0123456789-NESW 自己紹介制作物キャリアアウトプット連絡先スキル戻る').catch(() => {}),
  new Promise(r => setTimeout(r, 3000)),
]);

const anisotropy = renderer.capabilities.getMaxAnisotropy();
const flowGround = addWorld(scene);
addHud(scene, anisotropy);

// ---------- モニター ----------
const subs: (Panel | undefined)[] = []; // 番号ごとのサブモニター(初めて開くときに作る)
const isOpen = (i: number) => subs[i]?.target === 1;
const main = makePanel(MAIN_W, PANEL_H, MAIN_HH, anisotropy, p => drawMain(p, isOpen));
main.btns = MAIN_BUTTONS;
main.target = 1;
let topOrder = main.mesh.renderOrder = 10;
scene.add(main.mesh);
const panels = () => [main, ...subs].filter(p => p !== undefined);

// メインの左右で、端が緯度 LAT_LIMIT を越えず、開いているサブとの重なりがいちばん小さい場所をランダムに探す
function findSpot(self: Panel): [u: number, v: number] {
  const M = .03, A = main.hw / R, b = MAIN_HH / R, latMax = rad(LAT_LIMIT) - b;
  const half = (lat: number) => MAIN_HH / (R * Math.cos(lat)); // その緯度に置いたサブの経度の半幅
  let best: [number, number] = [0, 0], bestScore = Infinity;
  for (let k = 0; k < 200 && bestScore > 0; k++) {
    const lat = (Math.random() * 2 - 1) * latMax, a = half(lat);
    const lon = (Math.random() < .5 ? -1 : 1) * (A + a + M + Math.random() * .35);
    let score = 0;
    for (const q of subs) {
      if (!q || q === self || !q.target) continue;
      score += Math.max(0, a + half(q.v / R) + M - Math.abs(lon - q.u / R)) * Math.max(0, 2 * b + M - Math.abs(lat - q.v / R));
    }
    if (score < bestScore) { bestScore = score; best = [lon * R, lat * R]; }
  }
  return best;
}

// ---------- 視点 ----------
let yaw = 0, pitch = 0, targetYaw = 0, targetPitch = 0;
const lookAt = (p: Panel) => { targetYaw = -p.u / R; targetPitch = p.v / R; }; // そのモニターを視点の真ん中に捉える

function toggle(i: number, on = !isOpen(i)): void {
  if (on) {
    let p = subs[i];
    if (!p) {
      p = subs[i] = makePanel(SUB_W, PANEL_H, MAIN_HH, anisotropy, q => drawSub(q, i, isOpen));
      p.btns = subButtons(i);
      scene.add(p.mesh);
    }
    place(p, ...findSpot(p)); p.t = 0; p.target = 1; p.scroll = 0; p.mesh.renderOrder = ++topOrder; p.draw();
    lookAt(p);
  } else {
    const p = subs[i];
    if (!p) return;
    p.target = 0; p.hover = null;
    if (i === WORKS) subs.forEach((q, k) => { if (q && k >= DETAIL) q.target = 0; }); // 制作物を閉じたら、その詳細も閉じる
    const works = subs[WORKS];
    lookAt(i >= DETAIL && works && isOpen(WORKS) ? works : main); // 一つ前の画面(作品の詳細なら制作物、それ以外はメイン)へ視点を戻す
  }
  main.draw();
  const works = subs[WORKS];
  if (i >= DETAIL && works) works.dirty = true; // 開いている作品の六角形の表示を更新
}

function scrollBy(p: Panel, d: number): void {
  const y = THREE.MathUtils.clamp(p.scroll + d, 0, p.max);
  if (y !== p.scroll) { p.scroll = y; p.dirty = true; } // 描き直しは毎フレーム 1 回にまとめる
}

// ---------- 操作: ドラッグで視点移動、クリックでボタン、ホイールでスクロール ----------
let drag: { x: number; y: number; moved: number; panel: Panel | null } | null = null;
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();

// [ポインターの下のモニター, その中のボタン]。後から開いたものが手前
function pick(e: { clientX: number; clientY: number }): [Panel | null, Button | null] {
  ptr.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(ptr, camera);
  for (const p of panels().filter(q => q.target).sort((a, b) => b.mesh.renderOrder - a.mesh.renderOrder)) {
    const uv = ray.intersectObject(p.mesh)[0]?.uv; if (!uv) continue;
    const px = uv.x * p.cv.width, py = (1 - uv.y) * p.cv.height;
    // scrolls つきのボタンは中身と一緒にスクロールするので、見えている範囲でだけ、スクロール量を足して判定する
    return [p, p.btns.find(b => b.scrolls ? py > VIEW_TOP && p.ctx.isPointInPath(b.path, px, py + p.scroll) : p.ctx.isPointInPath(b.path, px, py)) ?? null];
  }
  return [null, null];
}
function setHover(p: Panel | null, b: Button | null): void {
  for (const q of panels()) { const nb = q === p ? b : null; if (q.hover !== nb) { q.hover = nb; q.draw(); } }
  el.style.cursor = b ? 'pointer' : drag ? 'grabbing' : 'grab';
}

el.addEventListener('pointerdown', e => {
  el.setPointerCapture(e.pointerId);
  const p = e.pointerType === 'mouse' ? null : pick(e)[0]; // タッチでは、スクロールできるサブの上のドラッグをスクロールに使う
  drag = { x: e.clientX, y: e.clientY, moved: 0, panel: p?.max ? p : null };
});
el.addEventListener('wheel', e => { // ホイールは、カーソルの下のサブをスクロール
  const [p] = pick(e);
  if (p?.max) { e.preventDefault(); scrollBy(p, e.deltaY * (e.deltaMode ? 40 : 2.5)); }
}, { passive: false });
el.addEventListener('pointermove', e => {
  if (!drag) { setHover(...pick(e)); return; }
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y, k = rad(camera.fov) / innerHeight;
  drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
  if (drag.moved < 6) return;
  // 画面上の 1px がサブの canvas の何 px にあたるか(正面にあるときの概算)
  if (drag.panel) scrollBy(drag.panel, -dy * PANEL_H * Math.tan(rad(camera.fov / 2)) / (innerHeight * Math.tan(MAIN_HH / R)));
  else { targetYaw += dx * k; targetPitch = THREE.MathUtils.clamp(targetPitch + dy * k, -1.4, 1.4); }
  setHover(null, null);
});
el.addEventListener('pointerup', e => {
  const d = drag; drag = null;
  const [p, b] = pick(e);
  if (d && d.moved < 6) {
    if (b) toggle(b.i);
    else if (p && p !== main) p.mesh.renderOrder = ++topOrder; // 重なったサブはクリックで手前へ
  }
  setHover(p, e.pointerType === 'mouse' ? b : null);
});
el.addEventListener('pointercancel', () => { drag = null; });

function resize(): void {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  // 縦の画角は 56°。縦長の画面では、メインモニターの幅が収まるように広げる
  camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.max(Math.tan(rad(28)), .34 / camera.aspect)));
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();
main.draw();

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let last = performance.now();
renderer.setAnimationLoop(now => {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  yaw += (targetYaw - yaw) * .12; pitch += (targetPitch - pitch) * .12;
  camera.rotation.set(pitch, yaw, 0);
  if (!still) flowGround(dt);
  for (const p of panels()) {
    p.t = still || Math.abs(p.target - p.t) < .002 ? p.target : p.t + (p.target - p.t) * .18;
    if (p.shown !== p.t) shape(p);
    p.mesh.visible = p.t > .004;
    if (p.dirty) { p.dirty = false; p.draw(); }
  }
  renderer.render(scene, camera);
});
