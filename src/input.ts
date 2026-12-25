import * as THREE from "three";
import { rad } from "./core/config";
import { buttonAt } from "./core/hit";
import type { Button } from "./core/layout";
import { dragToScroll } from "./core/view";
import type { Panel } from "./panel";

type Deps = {
  el: HTMLCanvasElement;
  camera: THREE.PerspectiveCamera;
  view: { target: { yaw: number; pitch: number } };
  monitors: { panels: () => Panel[]; toggle: (i: number) => void; raise: (p: Panel) => void };
};
type Point = { clientX: number; clientY: number };

// 操作: ドラッグで視点移動、クリックでボタン、ホイールでスクロール
export function bindInput({ el, camera, view, monitors }: Deps): void {
  let drag: { x: number; y: number; moved: number; panel: Panel | null } | null = null;
  const ray = new THREE.Raycaster(),
    ptr = new THREE.Vector2();

  // [ポインターの下のモニター, その中のボタン]。後から開いたものが手前
  function pick(e: Point): [Panel | null, Button | null] {
    ptr.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    ray.setFromCamera(ptr, camera);
    const open = monitors.panels().filter((q) => q.target);
    for (const p of open.sort((a, b) => b.order - a.order)) {
      const uv = ray.intersectObject(p.mesh)[0]?.uv;
      if (uv) return [p, buttonAt(p.btns, uv.x * p.cv.width, (1 - uv.y) * p.cv.height, p.scroll)];
    }
    return [null, null];
  }

  const cursor = (b: Button | null) => (b ? "pointer" : drag ? "grabbing" : "grab");
  function setHover(p: Panel | null, b: Button | null): void {
    for (const q of monitors.panels()) {
      const nb = q === p ? b : null;
      if (q.hover !== nb) {
        q.hover = nb;
        q.draw();
      }
    }
    el.style.cursor = cursor(b);
  }

  function scrollBy(p: Panel, d: number): void {
    const y = THREE.MathUtils.clamp(p.scroll + d, 0, p.max);
    p.dirty ||= y !== p.scroll; // 描き直しは毎フレーム 1 回にまとめる
    p.scroll = y;
  }

  function turn(dx: number, dy: number): void {
    const k = rad(camera.fov) / innerHeight;
    view.target.yaw += dx * k;
    view.target.pitch = THREE.MathUtils.clamp(view.target.pitch + dy * k, -1.4, 1.4);
  }

  function click(p: Panel | null, b: Button | null): void {
    if (b) monitors.toggle(b.i);
    else if (p) monitors.raise(p); // 重なったサブはクリックで手前へ
  }

  el.addEventListener("pointerdown", (e) => {
    el.setPointerCapture(e.pointerId);
    const p = e.pointerType === "mouse" ? null : pick(e)[0]; // タッチでは、スクロールできるサブの上のドラッグをスクロールに使う
    drag = { x: e.clientX, y: e.clientY, moved: 0, panel: p?.max ? p : null };
  });
  // ホイールは、カーソルの下のサブをスクロール
  const onWheel = (e: WheelEvent) => {
    const [p] = pick(e);
    if (p?.max) {
      e.preventDefault();
      scrollBy(p, e.deltaY * (e.deltaMode ? 40 : 2.5));
    }
  };
  el.addEventListener("wheel", onWheel, { passive: false });
  el.addEventListener("pointermove", (e) => {
    if (!drag) {
      setHover(...pick(e));
      return;
    }
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    drag.x = e.clientX;
    drag.y = e.clientY;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    if (drag.moved < 6) return;
    if (drag.panel) scrollBy(drag.panel, dragToScroll(dy, camera.fov, innerHeight));
    else turn(dx, dy);
    setHover(null, null);
  });
  el.addEventListener("pointerup", (e) => {
    const clicked = drag !== null && drag.moved < 6;
    drag = null;
    const [p, b] = pick(e);
    if (clicked) click(p, b);
    setHover(p, e.pointerType === "mouse" ? b : null);
  });
  el.addEventListener("pointercancel", () => {
    drag = null;
  });
}
