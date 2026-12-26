import * as THREE from "three";
import { rad } from "./core/config";
import { buttonAt } from "./core/hit";
import type { Button } from "./core/layout";
import { dragToScroll, facing, scrollToShow } from "./core/view";
import type { Panel } from "./panel";

type Deps = {
  el: HTMLCanvasElement;
  camera: THREE.PerspectiveCamera;
  view: { target: { yaw: number; pitch: number } };
  monitors: {
    panels: () => Panel[];
    get: (i: number) => Panel | undefined;
    toggle: (i: number) => void;
    raise: (p: Panel) => void;
  };
};
type Point = { clientX: number; clientY: number };

/**
 * canvas の操作を受け付ける。ドラッグで視点移動、クリックでボタン、ホイールでスクロール。
 *
 * @param deps - 操作を受ける canvas(el)、カメラ、視点、モニターの管理
 * @returns キーボードの操作を canvas 側に映す関数。a11y 用の DOM から呼ぶ
 */
export function bindInput({ el, camera, view, monitors }: Deps): {
  showFocus: (panel: number, button: number | null) => void;
  hideFocus: () => void;
  scroll: (panel: number, d: number) => void;
} {
  let drag: { x: number; y: number; moved: number; panel: Panel | null } | null = null;
  const ray = new THREE.Raycaster(),
    ptr = new THREE.Vector2();

  /**
   * ポインターの下にあるものを探す。重なっていれば、手前のモニターを選ぶ。
   *
   * @param e - ポインターの位置
   * @returns [ポインターの下のモニター, その中のボタン]。なければ null
   */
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

  /**
   * カーソルの形を決める。
   *
   * @param b - ポインターの下のボタン。なければ null
   * @returns CSS の cursor の値
   */
  const cursor = (b: Button | null) => (b ? "pointer" : drag ? "grabbing" : "grab");
  /**
   * モニターのボタン 1 つだけに印を付け、ほかの印を消す。
   *
   * @param key - 印の種類。hover はポインター、focus はキーボードのフォーカス
   * @param p - 印を付けるボタンのあるモニター。null なら、すべての印を消す
   * @param b - 印を付けるボタン。null なら、すべての印を消す
   */
  function mark(key: "hover" | "focus", p: Panel | null, b: Button | null): void {
    for (const q of monitors.panels()) {
      const nb = q === p ? b : null;
      if (q[key] !== nb) {
        q[key] = nb;
        q.draw();
      }
    }
  }
  /**
   * ホバーの印とカーソルの形を、ポインターの下のものに合わせる。
   *
   * @param p - ポインターの下のモニター。なければ null
   * @param b - ポインターの下のボタン。なければ null
   */
  function setHover(p: Panel | null, b: Button | null): void {
    mark("hover", p, b);
    el.style.cursor = cursor(b);
  }

  /**
   * モニターの中身をスクロールする。スクロールできる範囲は越えない。
   *
   * @param p - スクロールするモニター
   * @param d - スクロールする量(canvas 上の px)。下が正
   */
  function scrollBy(p: Panel, d: number): void {
    const y = THREE.MathUtils.clamp(p.scroll + d, 0, p.max);
    p.dirty ||= y !== p.scroll; // 描き直しは毎フレーム 1 回にまとめる
    p.scroll = y;
  }

  /**
   * ドラッグした量だけ、視点の向かう先を動かす。
   *
   * @param dx - 横のドラッグ量(画面上の px)
   * @param dy - 縦のドラッグ量(画面上の px)
   */
  function turn(dx: number, dy: number): void {
    const k = rad(camera.fov) / innerHeight;
    view.target.yaw += dx * k;
    view.target.pitch = THREE.MathUtils.clamp(view.target.pitch + dy * k, -1.4, 1.4);
  }

  /**
   * ボタンを押す。リンクは別のタブで開き、それ以外は相手のモニターを開閉する。
   *
   * @param b - 押すボタン
   */
  function press(b: Button): void {
    if (b.href) window.open(b.href, "_blank", "noopener,noreferrer");
    else monitors.toggle(b.i);
  }
  /**
   * クリックを処理する。ボタンの上なら押し、モニターの上なら手前に出す。
   *
   * @param p - クリックした場所のモニター。なければ null
   * @param b - クリックした場所のボタン。なければ null
   */
  function click(p: Panel | null, b: Button | null): void {
    if (b) press(b);
    else if (p) monitors.raise(p); // 重なったサブはクリックで手前へ
  }

  el.addEventListener("pointerdown", (e) => {
    el.setPointerCapture(e.pointerId);
    const p = e.pointerType === "mouse" ? null : pick(e)[0]; // タッチでは、スクロールできるサブの上のドラッグをスクロールに使う
    drag = { x: e.clientX, y: e.clientY, moved: 0, panel: p?.max ? p : null };
  });
  /**
   * ホイールで、カーソルの下のサブモニターをスクロールする。
   *
   * @param e - ホイールのイベント
   */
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

  /**
   * キーボードのフォーカスを canvas に映す。
   *
   * @remarks
   * モニターを手前に出して正面に捉え、その中のボタンにフォーカスの印を付ける。
   * 隠れているボタンは、見える位置までスクロールする。
   *
   * @param panel - フォーカスのあるモニターの番号(メインは -1)
   * @param button - 印を付けるボタンの番号。null なら、どのボタンにも付けない
   */
  function showFocus(panel: number, button: number | null): void {
    const p = monitors.get(panel);
    if (!p) return;
    const b = p.btns.find((q) => q.i === button) ?? null;
    if (b?.scrolls) {
      p.scroll = scrollToShow(b.pts, p.max);
      p.dirty = true;
    }
    monitors.raise(p);
    mark("focus", p, b);
    view.target = facing(p);
  }
  /** キーボードのフォーカスの印を消す。 */
  function hideFocus(): void {
    mark("focus", null, null);
  }
  /**
   * 番号で指したモニターの中身をスクロールする。
   *
   * @param panel - モニターの番号(メインは -1)
   * @param d - スクロールする量(canvas 上の px)。下が正
   */
  function scroll(panel: number, d: number): void {
    const p = monitors.get(panel);
    if (p) scrollBy(p, d);
  }
  return { showFocus, hideFocus, scroll };
}
