import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { DETAIL, WORKS } from "./layout";
import { type Monitor, createMonitors } from "./monitors";

type Fake = Monitor & { i: number };
const fake = (i: number): Fake => {
  const m: Fake = {
    i,
    hw: 36,
    u: 0,
    v: 0,
    hover: "something",
    scroll: 5,
    t: 0.7,
    target: 0,
    dirty: false,
    order: 0,
    place: (u, v) => Object.assign(m, { u, v }),
    draw: vi.fn<() => void>(),
  };
  return m;
};

// 1 つめの候補はメインのすぐ右、2 つめは左の離れた場所になる乱数。open のたびに最初から
let n = 0;
const random = () => [0.5, 0.9, 0.1, 0.5, 0.1, 0.5][n++ % 6];
const NEAR_RIGHT = 36 + 42 + (0.03 + 0.035) * 133;
const make = vi.fn<(i: number, isOpen: (i: number) => boolean) => Fake>(fake);
const look = vi.fn<(p: Fake) => void>();
let mon: ReturnType<typeof createMonitors<Fake>>;
const sub = (i: number) => mon.panels().find((p) => p.i === i)!;
const open = (i: number) => {
  n = 0;
  mon.toggle(i);
  return sub(i);
};

beforeEach(() => {
  vi.clearAllMocks();
  mon = createMonitors(make, look, random);
});

describe("createMonitors", () => {
  it("メインは最初から開いている", () => {
    expect(make).toHaveBeenCalledWith(-1, mon.isOpen);
    expect(mon.main).toMatchObject({ i: -1, target: 1, order: 10 });
    expect(mon.panels()).toEqual([mon.main]);
  });

  it("開くと、メインの横に置いて手前に出し、視点を向ける", () => {
    const p = open(2);
    expect(p).toMatchObject({ target: 1, t: 0, scroll: 0, order: 11 });
    expect(p.u).toBeCloseTo(NEAR_RIGHT, 9); // メインのすぐ右
    expect(p.draw).toHaveBeenCalledTimes(1);
    expect(mon.main.draw).toHaveBeenCalledTimes(1); // 開いているボタンの表示を更新
    expect(look).toHaveBeenLastCalledWith(p);
    expect(mon.isOpen(2)).toBe(true);
    expect(mon.isOpen(3)).toBe(false);
  });

  it("閉じると、メインへ視点を戻す", () => {
    const p = open(2);
    mon.toggle(2);
    expect(p).toMatchObject({ target: 0, hover: null });
    expect(look).toHaveBeenLastCalledWith(mon.main);
    expect(mon.main.draw).toHaveBeenCalledTimes(2);
    expect(p.dirty).toBe(false);
  });

  it("開き直すときは、作ってあるモニターを使い回す", () => {
    const p = open(2);
    mon.toggle(2);
    expect(open(2)).toBe(p);
    expect(make).toHaveBeenCalledTimes(2); // メインと 2 番
    expect(p.order).toBe(12);
  });

  it("開いているサブを避けて置き、閉じたサブの場所は使う", () => {
    open(0);
    expect(open(2).u).toBeLessThan(0); // 右は 0 番が開いているので左へ
    mon.toggle(2);
    mon.toggle(0);
    expect(open(3).u).toBeCloseTo(NEAR_RIGHT, 9); // 0 番は閉じたので右が空いている
  });

  it("作品の詳細は、制作物のすぐ横に置く。メインと重なる側は避ける", () => {
    const works = open(WORKS);
    expect(works.u).toBeCloseTo(NEAR_RIGHT, 9);
    expect(open(DETAIL).u).toBeCloseTo(2 * NEAR_RIGHT, 9); // 制作物のすぐ右
    mon.toggle(DETAIL);
    n = 3; // 1 つめの候補が制作物の左(メインの上)、2 つめが右になる乱数
    mon.toggle(DETAIL);
    expect(sub(DETAIL).u).toBeCloseTo(2 * NEAR_RIGHT, 9);
  });

  it("制作物が閉じているときに開いた詳細は、メインの横に置く", () => {
    expect(open(DETAIL).u).toBeCloseTo(NEAR_RIGHT, 9);
  });

  it("作品の詳細を閉じると、制作物へ視点を戻して六角形を描き直す", () => {
    const works = open(WORKS);
    const detail = open(DETAIL); // 詳細の最初の番号
    expect(look).toHaveBeenLastCalledWith(detail);
    expect(works.dirty).toBe(true);
    works.dirty = false;
    mon.toggle(DETAIL);
    expect(look).toHaveBeenLastCalledWith(works);
    expect(works.dirty).toBe(true);
  });

  it("制作物を閉じると、開いている詳細も閉じてメインへ戻る", () => {
    const works = open(WORKS);
    const other = open(0);
    const details = [open(DETAIL), open(DETAIL + 3)];
    works.dirty = false;
    mon.toggle(WORKS);
    expect(details.map((d) => d.target)).toEqual([0, 0]);
    expect(other.target).toBe(1); // ほかのセクションは閉じない
    expect(look).toHaveBeenLastCalledWith(mon.main);
    expect(works.dirty).toBe(false);
  });

  it("制作物が閉じているときに詳細を閉じたら、メインへ戻る", () => {
    open(DETAIL);
    mon.toggle(DETAIL);
    expect(look).toHaveBeenLastCalledWith(mon.main);
  });

  it("制作物以外を閉じても、詳細は閉じず、制作物が開いていてもメインへ戻る", () => {
    const works = open(WORKS);
    open(0);
    const detail = open(DETAIL);
    works.dirty = false;
    mon.toggle(0);
    expect(detail.target).toBe(1);
    expect(look).toHaveBeenLastCalledWith(mon.main);
    expect(works.dirty).toBe(false);
  });

  it("raise はサブを手前に出す。メインは動かさない", () => {
    const a = open(0);
    const b = open(2);
    mon.raise(a);
    expect(a.order).toBeGreaterThan(b.order);
    mon.raise(mon.main);
    expect(mon.main.order).toBe(10);
  });
});
