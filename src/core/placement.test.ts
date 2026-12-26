import { describe, expect, it } from "vite-plus/test";
import { LAT_LIMIT, MAIN_HH, R, rad } from "./config";
import { findSpot } from "./placement";

const MAIN_HW = 36;
const MAIN = { u: 0, v: 0, hw: MAIN_HW };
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
    const right = findSpot(MAIN, [], seq(0.5, 0.5, 0));
    expect(right[1]).toBeCloseTo(0, 9);
    expect(right[0]).toBeCloseTo(MAIN_HW + MAIN_HH + 0.03 * R, 9); // メインのすぐ右

    const left = findSpot(MAIN, [], seq(0.5, 0.49, 0));
    expect(left[0]).toBeCloseTo(-right[0], 9);

    const far = findSpot(MAIN, [], seq(0.5, 0.5, 1));
    expect(far[0]).toBeCloseTo(right[0] + 0.35 * R, 9);
  });

  it("端が緯度 LAT_LIMIT を越えない", () => {
    const top = findSpot(MAIN, [], seq(1, 0.5, 0));
    expect((top[1] + MAIN_HH) / R).toBeCloseTo(rad(LAT_LIMIT), 9);
    const bottom = findSpot(MAIN, [], seq(0, 0.5, 0));
    expect((bottom[1] - MAIN_HH) / R).toBeCloseTo(-rad(LAT_LIMIT), 9);
    // 高い位置では経度の幅が広がるので、そのぶんメインから離す
    expect(top[0]).toBeCloseTo(MAIN_HW + halfLon(top[1]) * R + 0.03 * R, 9);
  });

  it("親がメインでなければ、その親のすぐ横に、親の高さを中心にして置く", () => {
    const parent = { u: -120, v: 20, hw: MAIN_HH };
    const right = findSpot(parent, [], seq(0.5, 0.5, 0));
    expect(right[1]).toBeCloseTo(parent.v, 9);
    expect(right[0]).toBeCloseTo(parent.u + R * (2 * halfLon(parent.v) + 0.03), 9);
    const left = findSpot(parent, [], seq(0.5, 0.49, 0));
    expect(left[0]).toBeCloseTo(parent.u - R * (2 * halfLon(parent.v) + 0.03), 9);
    // 親の幅が狭ければ、そのぶん近づく
    const narrow = findSpot({ ...parent, hw: MAIN_HW }, [], seq(0.5, 0.5, 0));
    expect(right[0] - narrow[0]).toBeCloseTo((MAIN_HH - MAIN_HW) / Math.cos(parent.v / R), 9);
  });

  it("親が上下の端に近くても、端が緯度 LAT_LIMIT を越えない", () => {
    const limit = R * rad(LAT_LIMIT) - MAIN_HH; // 中心の高さの上限
    const high = { u: 0, v: limit, hw: MAIN_HH };
    expect(findSpot(high, [], seq(1, 0.5, 0))[1]).toBeCloseTo(limit, 9); // 上にはみ出すぶんは上限で止める
    expect(findSpot(high, [], seq(0, 0.5, 0))[1]).toBeCloseTo(0, 9); // 下へは、メインのときと同じ幅だけ動く
    const low = { u: 0, v: -limit, hw: MAIN_HH };
    expect(findSpot(low, [], seq(0, 0.5, 0))[1]).toBeCloseTo(-limit, 9);
    expect(findSpot(low, [], seq(1, 0.5, 0))[1]).toBeCloseTo(0, 9);
  });

  it("ほかのサブがなければ、最初の候補に決める", () => {
    let calls = 0;
    findSpot(MAIN, [], () => (calls++, 0.5));
    expect(calls).toBe(3);
  });

  it("開いているサブと重なる候補は避ける", () => {
    const random = () => seq(0.5, 0.9, 0.1, 0.5, 0.1, 0.1); // 1 つめの候補は右、2 つめは左
    const [u, v] = findSpot(MAIN, [], random());
    const other = { u, v, hw: MAIN_HH };
    const next = findSpot(MAIN, [other], random());
    expect(next[0]).toBeCloseTo(-u, 9);
    expect(apart(next, other)).toBe(true);
  });

  it("縦に離れていれば、同じ側でも重なりとみなさない", () => {
    const below = { u: MAIN_HW + MAIN_HH + 0.03 * R, v: -(2 * MAIN_HH + 0.03 * R), hw: MAIN_HH };
    const spot = findSpot(MAIN, [below], seq(0.5, 0.5, 0, 0.5, 0.1, 0));
    expect(spot[0]).toBeGreaterThan(0); // 1 つめの候補(右)のまま
    const tooClose = { ...below, v: below.v + 1 };
    expect(findSpot(MAIN, [tooClose], seq(0.5, 0.5, 0, 0.5, 0.1, 0))[0]).toBeLessThan(0);
  });

  it("上下の反対側にあるサブは、重なりとみなさない", () => {
    const [u, v] = findSpot(MAIN, [], seq(0.95, 0.5, 0)); // 上の端に近い候補
    const mirrored = { u, v: -v, hw: MAIN_HH };
    expect(findSpot(MAIN, [mirrored], seq(0.95, 0.5, 0, 0.5, 0.1, 0))).toEqual([u, v]);
  });

  it("横に離れていれば、同じ高さでも重なりとみなさない", () => {
    const first = MAIN_HW + MAIN_HH + 0.03 * R;
    const beside = { u: first + 2 * MAIN_HH + 0.03 * R, v: 0, hw: MAIN_HH };
    expect(findSpot(MAIN, [beside], seq(0.5, 0.5, 0, 0.5, 0.1, 0))[0]).toBeCloseTo(first, 9);
    const tooClose = { ...beside, u: beside.u - 1 };
    expect(findSpot(MAIN, [tooClose], seq(0.5, 0.5, 0, 0.5, 0.1, 0))[0]).toBeLessThan(0);
  });

  it("どこも重なるなら、重なりがいちばん小さい候補を選ぶ", () => {
    const first = MAIN_HW + MAIN_HH + 0.03 * R;
    // 右は大きく重なり、左は少しだけ重なる
    const others = [
      { u: first, v: 0, hw: MAIN_HH },
      { u: -first - 2 * MAIN_HH, v: 0, hw: MAIN_HH },
    ];
    const spot = findSpot(MAIN, others, seq(0.5, 0.5, 0, 0.5, 0.1, 0));
    expect(spot[0]).toBeCloseTo(-first, 9);
    // 並びが逆でも、小さいほうを選ぶ
    const flipped = findSpot(MAIN, others, seq(0.5, 0.1, 0, 0.5, 0.5, 0));
    expect(flipped[0]).toBeCloseTo(-first, 9);
  });

  it("重ならない場所が見つからなければ、候補を 200 個で打ち切る", () => {
    let calls = 0;
    findSpot(MAIN, [{ u: MAIN_HW + MAIN_HH + 0.03 * R, v: 0, hw: MAIN_HH }], () => (calls++, 0.5));
    expect(calls).toBe(200 * 3);
  });

  it("乱数を渡さなくても、条件を満たす場所を返す", () => {
    const others = [{ u: 100, v: 0, hw: MAIN_HH }];
    for (let k = 0; k < 20; k++) {
      const [u, v] = findSpot(MAIN, others);
      expect(Math.abs(v) + MAIN_HH).toBeLessThanOrEqual(R * rad(LAT_LIMIT) + 1e-9);
      expect(Math.abs(u)).toBeGreaterThanOrEqual(MAIN_HW + MAIN_HH);
      expect(apart([u, v], others[0])).toBe(true);
    }
  });
});
