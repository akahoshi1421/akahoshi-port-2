import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { DETAIL, WORKS } from "./layout";
import { type Monitor, createMonitors } from "./monitors";

type Fake = Monitor & { i: number };
const fake = (i: number): Fake => {
  const m = {
    i,
    hw: 36,
    u: 0,
    v: 0,
    hover: null,
    scroll: 0,
    t: 0,
    target: 0,
    dirty: false,
    order: 0,
  };
  return { ...m, place: () => {}, draw: () => {} };
};
let mon: ReturnType<typeof createMonitors<Fake>>;
beforeEach(() => {
  mon = createMonitors(fake, () => {});
});

describe("createMonitors の購読", () => {
  it("get は番号でモニターを返す。メインは -1", () => {
    expect(mon.get(-1)).toBe(mon.main);
    expect(mon.get(0)).toBeUndefined(); // 0 番はメインではなく、まだ作っていないサブ
    mon.toggle(0);
    expect(mon.get(0)).toMatchObject({ i: 0, target: 1 });
  });

  it("開閉のたびに、開いているサブの番号を小さい順で知らせる", () => {
    const seen: (readonly number[])[] = [];
    const stop = mon.subscribe(() => seen.push(mon.getOpen()));
    expect(mon.getOpen()).toEqual([]);
    mon.toggle(DETAIL + 4);
    mon.toggle(DETAIL + 10);
    mon.toggle(2);
    mon.toggle(DETAIL + 4);
    expect(seen).toEqual([
      [DETAIL + 4],
      [DETAIL + 4, DETAIL + 10],
      [2, DETAIL + 4, DETAIL + 10],
      [2, DETAIL + 10],
    ]);
    expect(mon.getOpen()).toBe(mon.getOpen()); // 変化がなければ同じ配列のまま
    expect(seen[2]).not.toBe(seen[1]);

    stop();
    mon.toggle(0);
    expect(seen).toHaveLength(4); // 購読をやめたあとは知らせない
    expect(mon.getOpen()).toEqual([0, 2, DETAIL + 10]);
  });

  it("制作物を閉じたときは、一緒に閉じた詳細も番号から消える", () => {
    mon.toggle(WORKS);
    mon.toggle(DETAIL);
    const listener = vi.fn<() => void>();
    mon.subscribe(listener);
    mon.toggle(WORKS);
    expect(mon.getOpen()).toEqual([]);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
