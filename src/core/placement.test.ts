import { describe, expect, it } from "vite-plus/test";
import { LAT_LIMIT, MAIN_HH, R, rad } from "./config";
import { findSpot } from "./placement";

const MAIN_HW = 36;
const B = MAIN_HH / R;
const halfLon = (v: number) => MAIN_HH / (R * Math.cos(v / R));
// 決まった数を順番に返す乱数
const seq = (...values: number[]) => {
  let n = 0;
  return () => values[n++ % values.length];
};
// 2 つのモニターが、隙間を空けて離れているか
const apart = ([u, v]: number[], q: { u: number; v: number }) =>
  Math.abs(v - q.v) / R >= 2 * B + 0.03 - 1e-9 ||
  Math.abs(u - q.u) / R >= halfLon(v) + halfLon(q.v) + 0.03 - 1e-9;

describe("findSpot", () => {
  it("乱数の 1 つめが高さ、2 つめが左右、3 つめがメインからの距離を決める", () => {
    const right = findSpot(MAIN_HW, [], seq(0.5, 0.5, 0));
    expect(right[1]).toBeCloseTo(0, 9);
    expect(right[0]).toBeCloseTo(MAIN_HW + MAIN_HH + 0.03 * R, 9); // メインのすぐ右

    const left = findSpot(MAIN_HW, [], seq(0.5, 0.49, 0));
    expect(left[0]).toBeCloseTo(-right[0], 9);

    const far = findSpot(MAIN_HW, [], seq(0.5, 0.5, 1));
    expect(far[0]).toBeCloseTo(right[0] + 0.35 * R, 9);
  });

  it("端が緯度 LAT_LIMIT を越えない", () => {
    const top = findSpot(MAIN_HW, [], seq(1, 0.5, 0));
    expect((top[1] + MAIN_HH) / R).toBeCloseTo(rad(LAT_LIMIT), 9);
    const bottom = findSpot(MAIN_HW, [], seq(0, 0.5, 0));
    expect((bottom[1] - MAIN_HH) / R).toBeCloseTo(-rad(LAT_LIMIT), 9);
    // 高い位置では経度の幅が広がるので、そのぶんメインから離す
    expect(top[0]).toBeCloseTo(MAIN_HW + halfLon(top[1]) * R + 0.03 * R, 9);
  });

  it("ほかのサブがなければ、最初の候補に決める", () => {
    let calls = 0;
    findSpot(MAIN_HW, [], () => (calls++, 0.5));
    expect(calls).toBe(3);
  });

  it("開いているサブと重なる候補は避ける", () => {
    const random = () => seq(0.5, 0.9, 0.1, 0.5, 0.1, 0.1); // 1 つめの候補は右、2 つめは左
    const [u, v] = findSpot(MAIN_HW, [], random());
    const other = { u, v };
    const next = findSpot(MAIN_HW, [other], random());
    expect(next[0]).toBeCloseTo(-u, 9);
    expect(apart(next, other)).toBe(true);
  });

  it("縦に離れていれば、同じ側でも重なりとみなさない", () => {
    const below = { u: MAIN_HW + MAIN_HH + 0.03 * R, v: -(2 * MAIN_HH + 0.03 * R) };
    const spot = findSpot(MAIN_HW, [below], seq(0.5, 0.5, 0, 0.5, 0.1, 0));
    expect(spot[0]).toBeGreaterThan(0); // 1 つめの候補(右)のまま
    const tooClose = { ...below, v: below.v + 1 };
    expect(findSpot(MAIN_HW, [tooClose], seq(0.5, 0.5, 0, 0.5, 0.1, 0))[0]).toBeLessThan(0);
  });

  it("上下の反対側にあるサブは、重なりとみなさない", () => {
    const [u, v] = findSpot(MAIN_HW, [], seq(0.95, 0.5, 0)); // 上の端に近い候補
    const mirrored = { u, v: -v };
    expect(findSpot(MAIN_HW, [mirrored], seq(0.95, 0.5, 0, 0.5, 0.1, 0))).toEqual([u, v]);
  });

  it("横に離れていれば、同じ高さでも重なりとみなさない", () => {
    const first = MAIN_HW + MAIN_HH + 0.03 * R;
    const beside = { u: first + 2 * MAIN_HH + 0.03 * R, v: 0 };
    expect(findSpot(MAIN_HW, [beside], seq(0.5, 0.5, 0, 0.5, 0.1, 0))[0]).toBeCloseTo(first, 9);
    const tooClose = { ...beside, u: beside.u - 1 };
    expect(findSpot(MAIN_HW, [tooClose], seq(0.5, 0.5, 0, 0.5, 0.1, 0))[0]).toBeLessThan(0);
  });

  it("どこも重なるなら、重なりがいちばん小さい候補を選ぶ", () => {
    const first = MAIN_HW + MAIN_HH + 0.03 * R;
    // 右は大きく重なり、左は少しだけ重なる
    const others = [
      { u: first, v: 0 },
      { u: -first - 2 * MAIN_HH, v: 0 },
    ];
    const spot = findSpot(MAIN_HW, others, seq(0.5, 0.5, 0, 0.5, 0.1, 0));
    expect(spot[0]).toBeCloseTo(-first, 9);
    // 並びが逆でも、小さいほうを選ぶ
    const flipped = findSpot(MAIN_HW, others, seq(0.5, 0.1, 0, 0.5, 0.5, 0));
    expect(flipped[0]).toBeCloseTo(-first, 9);
  });

  it("重ならない場所が見つからなければ、候補を 200 個で打ち切る", () => {
    let calls = 0;
    findSpot(MAIN_HW, [{ u: MAIN_HW + MAIN_HH + 0.03 * R, v: 0 }], () => (calls++, 0.5));
    expect(calls).toBe(200 * 3);
  });

  it("乱数を渡さなくても、条件を満たす場所を返す", () => {
    const others = [{ u: 100, v: 0 }];
    for (let k = 0; k < 20; k++) {
      const [u, v] = findSpot(MAIN_HW, others);
      expect(Math.abs(v) + MAIN_HH).toBeLessThanOrEqual(R * rad(LAT_LIMIT) + 1e-9);
      expect(Math.abs(u)).toBeGreaterThanOrEqual(MAIN_HW + MAIN_HH);
      expect(apart([u, v], others[0])).toBe(true);
    }
  });
});
