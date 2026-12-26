import { parentOf } from "./layout";
import { findSpot } from "./placement";

// 開閉の管理に必要な、モニター 1 枚ぶんの状態(panel.ts の Panel がこれを満たす)
export type Monitor = {
  hw: number; // 幅の半分(弧長)
  u: number; // 中心の位置(弧長)
  v: number;
  hover: unknown;
  scroll: number;
  t: number; // 開き具合 0..1
  target: number; // 向かう先の開き具合。1 = 開く、0 = 閉じる
  dirty: boolean; // 次のフレームで描き直す
  order: number; // 重なりの順。大きいほど手前
  place: (u: number, v: number) => void;
  draw: () => void;
};

// モニターの開閉を管理する。make(i) は i 番のモニターを作る(メインは -1)。look(p) は視点を p に向ける
export function createMonitors<P extends Monitor>(
  make: (i: number, isOpen: (i: number) => boolean) => P,
  look: (p: P) => void,
  random?: () => number,
) {
  // P のまま書き換えると型が合わないので、状態を書き換えるところでは Monitor として扱う
  const subs = new Map<number, P>(); // 番号ごとのサブモニター(初めて開くときに作る)
  const isOpen = (i: number) => subs.get(i)?.target === 1;
  const main = make(-1, isOpen);
  const state: Monitor = main;
  state.target = 1;
  let top = (state.order = 10);
  const panels = () => [main, ...subs.values()];
  const get = (i: number): P | undefined => (i < 0 ? main : subs.get(i)); // メインは -1

  // 開いているサブの番号(小さい順)。画面の外(a11y 用の DOM)が開閉に追従するために購読する。
  // 変わるたびに新しい配列に置き換えるので、前の値と === で比べれば変化がわかる
  let openIds: readonly number[] = [];
  const listeners = new Set<() => void>();
  function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }
  function notify(): void {
    openIds = [...subs.keys()].filter(isOpen).sort((a, b) => a - b);
    for (const listener of listeners) listener();
  }

  // 重なったサブを手前に出す
  function raise(p: P): void {
    const m: Monitor = p;
    if (p !== main) m.order = ++top;
  }

  // i 番のサブ。なければ作る
  function sub(i: number): P {
    const p = subs.get(i) ?? make(i, isOpen);
    subs.set(i, p);
    return p;
  }

  // 一つ上の画面(親)。親が閉じていたらメイン
  const parent = (i: number): P => (isOpen(parentOf(i)) ? subs.get(parentOf(i))! : main);

  function open(i: number): void {
    const p = sub(i);
    const m: Monitor = p;
    // 親のすぐ横で、開いているモニターを避けて置く(これから開く p はまだ閉じているので、相手に入らない)
    m.place(
      ...findSpot(
        parent(i),
        panels().filter((q) => q.target === 1),
        random,
      ),
    );
    m.t = 0;
    m.target = 1;
    m.scroll = 0;
    raise(p);
    m.draw();
    look(p); // 開いたモニターを視点の真ん中に捉える
  }

  // i 番から開いたモニター(子)を閉じる
  // ponytail: 子だけを閉じる。3 階層にするなら、孫まで閉じるように再帰にする
  function closeChildren(i: number): void {
    for (const [k, q] of subs as Map<number, Monitor>) if (parentOf(k) === i) q.target = 0;
  }

  function close(i: number): void {
    const m: Monitor | undefined = subs.get(i);
    if (!m) return;
    m.target = 0;
    m.hover = null;
    closeChildren(i);
    look(parent(i)); // 戻るときは、必ず一つ前の画面(親)へ視点を戻す
  }

  function toggle(i: number): void {
    if (isOpen(i)) close(i);
    else open(i);
    main.draw();
    const up: Monitor | undefined = subs.get(parentOf(i));
    if (up) up.dirty = true; // 親の表示を更新(制作物なら、開いている作品の六角形)
    notify();
  }

  return { main, panels, get, isOpen, toggle, raise, subscribe, getOpen: () => openIds };
}
