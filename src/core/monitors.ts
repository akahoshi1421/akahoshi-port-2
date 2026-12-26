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
  /**
   * モニターを置く場所を決める。
   *
   * @param u - 中心の横の位置(球面上の弧長)
   * @param v - 中心の縦の位置(球面上の弧長)
   */
  place: (u: number, v: number) => void;
  /** 中身を描き直す。 */
  draw: () => void;
};

/**
 * モニターの開閉を管理するものを作る。
 *
 * @remarks
 * メインモニターはすぐに作って開く。サブモニターは、初めて開くときに作る。
 *
 * @typeParam P - モニターの型
 * @param make - 番号 i のモニターを作る関数(メインは -1)。isOpen は、番号のモニターが開いているかを返す
 * @param look - 視点をモニターに向ける関数
 * @param random - 0 以上 1 未満の乱数を返す関数。サブモニターを出す場所を選ぶのに使う
 * @returns メインモニター main と、モニターを操作する関数
 */
export function createMonitors<P extends Monitor>(
  make: (i: number, isOpen: (i: number) => boolean) => P,
  look: (p: P) => void,
  random?: () => number,
) {
  // P のまま書き換えると型が合わないので、状態を書き換えるところでは Monitor として扱う
  const subs = new Map<number, P>(); // 番号ごとのサブモニター(初めて開くときに作る)
  /**
   * サブモニターが開いているかを調べる。
   *
   * @param i - モニターの番号
   * @returns 開いているか、開いていく途中なら true
   */
  const isOpen = (i: number) => subs.get(i)?.target === 1;
  const main = make(-1, isOpen);
  const state: Monitor = main;
  state.target = 1;
  let top = (state.order = 10);
  /**
   * これまでに作ったモニターを並べる。
   *
   * @returns メインと、作った順のサブモニター(閉じているものも含む)
   */
  const panels = () => [main, ...subs.values()];
  /**
   * 番号からモニターを得る。
   *
   * @param i - モニターの番号(メインは -1)
   * @returns モニター。まだ作っていなければ undefined
   */
  const get = (i: number): P | undefined => (i < 0 ? main : subs.get(i));

  // 開いているサブの番号(小さい順)。画面の外(a11y 用の DOM)が開閉に追従するために購読する。
  // 変わるたびに新しい配列に置き換えるので、前の値と === で比べれば変化がわかる
  let openIds: readonly number[] = [];
  const listeners = new Set<() => void>();
  /**
   * 開いているサブモニターが変わったときに呼ぶ関数を登録する。
   *
   * @param listener - 変わるたびに呼ぶ関数
   * @returns 登録を取り消す関数
   */
  function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }
  /** 開いているサブモニターの番号を作り直し、登録された関数を呼ぶ。 */
  function notify(): void {
    openIds = [...subs.keys()].filter(isOpen).sort((a, b) => a - b);
    for (const listener of listeners) listener();
  }

  /**
   * 重なったサブモニターを手前に出す。メインは動かさない。
   *
   * @param p - 手前に出すモニター
   */
  function raise(p: P): void {
    const m: Monitor = p;
    if (p !== main) m.order = ++top;
  }

  /**
   * 番号からサブモニターを得る。なければ作る。
   *
   * @param i - モニターの番号
   * @returns サブモニター
   */
  function sub(i: number): P {
    const p = subs.get(i) ?? make(i, isOpen);
    subs.set(i, p);
    return p;
  }

  /**
   * モニターの一つ上の画面(親)を得る。
   *
   * @param i - モニターの番号
   * @returns 親のモニター。親が閉じていたらメイン
   */
  const parent = (i: number): P => (isOpen(parentOf(i)) ? subs.get(parentOf(i))! : main);

  /**
   * サブモニターを親のすぐ横に開き、視点を向ける。
   *
   * @param i - モニターの番号
   */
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

  // ponytail: 子だけを閉じる。3 階層にするなら、孫まで閉じるように再帰にする
  /**
   * モニターから開いたモニター(子)を閉じる。
   *
   * @param i - 親のモニターの番号
   */
  function closeChildren(i: number): void {
    for (const [k, q] of subs as Map<number, Monitor>) if (parentOf(k) === i) q.target = 0;
  }

  /**
   * サブモニターと、そこから開いたモニターを閉じ、視点を親へ戻す。
   *
   * @param i - モニターの番号
   */
  function close(i: number): void {
    const m: Monitor | undefined = subs.get(i);
    if (!m) return;
    m.target = 0;
    m.hover = null;
    closeChildren(i);
    look(parent(i)); // 戻るときは、必ず一つ前の画面(親)へ視点を戻す
  }

  /**
   * サブモニターを開閉する。開いていれば閉じ、閉じていれば開く。
   *
   * @param i - モニターの番号
   */
  function toggle(i: number): void {
    if (isOpen(i)) close(i);
    else open(i);
    main.draw();
    const up: Monitor | undefined = subs.get(parentOf(i));
    if (up) up.dirty = true; // 親の表示を更新(制作物なら、開いている作品の六角形)
    notify();
  }

  return {
    main,
    panels,
    get,
    isOpen,
    toggle,
    raise,
    subscribe,
    /**
     * 開いているサブモニターの番号を得る。
     *
     * @returns 番号を小さい順に並べた配列。変わるたびに新しい配列になる
     */
    getOpen: () => openIds,
  };
}
