import * as THREE from "three";
import { MAIN_HH } from "./core/config";
import { MAIN_BUTTONS, MAIN_W, PANEL_H, SECTIONS, SUB_W, subButtons } from "./core/layout";
import { createMonitors } from "./core/monitors";
import { facing, fovFor, stepOpen } from "./core/view";
import { mountA11y } from "./a11y/App";
import content from "./content.json";
import { addHud } from "./hud";
import { whenImageLoads } from "./image";
import { bindInput } from "./input";
import { type Panel, makePanel, shape } from "./panel";
import { drawMain, drawSub } from "./screens";
import { addWorld } from "./world";

// 色は sRGB の値をそのまま出す(シェーダーと canvas テクスチャで色がずれないように)。色を作る前に切り替える
THREE.ColorManagement.enabled = false;
/**
 * WebGL のレンダラーを作る。
 *
 * @remarks
 * WebGL が使えないときは、表示できないことを知らせる文を画面に出して、例外をそのまま投げる。
 *
 * @returns レンダラー
 */
function createRenderer(): THREE.WebGLRenderer {
  try {
    return new THREE.WebGLRenderer({ antialias: true });
  } catch (e) {
    document.body.innerHTML = '<div id="err">WebGL が使えないため表示できません。</div>';
    throw e;
  }
}
const renderer = createRenderer();
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const el = renderer.domElement;
el.setAttribute("aria-hidden", "true"); // 読み上げには、同じ内容の DOM(#a11y)を使う

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(56, 1, 0.5, 200000);
camera.rotation.order = "YXZ";

const anisotropy = renderer.capabilities.getMaxAnisotropy();

// モニターの中に並ぶものの数とリンク先
const ITEMS = {
  works: content.works.length,
  output: content.output.map((o) => o.url),
  contact: content.contact.map((c) => c.url),
  links: content.works.map((w) => w.links.map((l) => l.url)),
};

/**
 * モニターを作って、シーンに足す。
 *
 * @param i - モニターの番号(メインは -1)
 * @param isOpen - 番号のモニターが開いているかを返す関数
 * @returns モニター
 */
function make(i: number, isOpen: (i: number) => boolean): Panel {
  const p =
    i < 0
      ? makePanel([MAIN_W, PANEL_H], MAIN_HH, anisotropy, (q) => drawMain(q, isOpen))
      : makePanel([SUB_W, PANEL_H], MAIN_HH, anisotropy, (q) => drawSub(q, i, isOpen));
  p.btns = i < 0 ? MAIN_BUTTONS : subButtons(i, ITEMS);
  scene.add(p.mesh);
  return p;
}

// 視点。target へなめらかに向かう
const view = { yaw: 0, pitch: 0, target: { yaw: 0, pitch: 0 } };
const monitors = createMonitors(make, (p) => {
  view.target = facing(p);
});
// 読み上げ用の DOM は、フォントを待たずに出す
mountA11y(document.getElementById("a11y")!, {
  ...monitors,
  ...bindInput({ el, camera, view, monitors }),
});

/** すべてのモニターを、次のフレームで描き直す。画像やフォントがあとから読めたときに呼ぶ。 */
const redraw = (): void => {
  for (const p of monitors.panels()) p.dirty = true;
};
whenImageLoads(redraw);

// canvas に描く文字のフォントを待つ(3 秒たっても読めなければ、代替フォントで続行して、読めたら描き直す)。
// 日本語フォントは文字ごとに分割配信されるので、使う文字を渡して読み込む。中身の文字は content.json から集める
const UI_CHARS =
  "MONITOR 0123456789-NESW BACK 自己紹介制作物キャリアアウトプット連絡先スキル戻る…リンク:";
const chars = [...new Set(UI_CHARS + JSON.stringify([SECTIONS, content]))].join("");
const fonts = document.fonts.load('900 80px "Noto Serif JP"', chars).catch(() => {});
await Promise.race([fonts, new Promise((r) => setTimeout(r, 3000))]);
void fonts.then(redraw);

const flowGround = addWorld(scene);
addHud(scene, anisotropy);

/** レンダラーの大きさとカメラの画角を、ウィンドウの大きさに合わせる。 */
function resize(): void {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = fovFor(camera.aspect);
  camera.updateProjectionMatrix();
}
addEventListener("resize", resize);
resize();
for (const p of monitors.panels()) p.draw(); // フォントを待つあいだに開いたモニターも、読み込んだフォントで描き直す
document.body.append(el); // 描けるようになってから画面に出す

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
/**
 * モニター 1 枚を 1 フレームぶん進める。開閉を進め、必要なら形を作り直して描き直す。
 *
 * @param p - 進めるモニター
 */
function tick(p: Panel): void {
  p.t = stepOpen(p.t, p.target, still);
  if (p.shown !== p.t) shape(p);
  p.mesh.visible = p.t > 0.004;
  if (p.dirty) {
    p.dirty = false;
    p.draw();
  }
}

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  view.yaw += (view.target.yaw - view.yaw) * 0.12;
  view.pitch += (view.target.pitch - view.pitch) * 0.12;
  camera.rotation.set(view.pitch, view.yaw, 0);
  if (!still) flowGround(dt);
  monitors.panels().forEach(tick);
  renderer.render(scene, camera);
});
