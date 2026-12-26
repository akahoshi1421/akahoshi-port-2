import { describe, expect, it } from "vite-plus/test";
import { MAIN_HH, R } from "./config";
import { PANEL_H, VIEW_BOTTOM } from "./layout";
import {
  TAG_MARGIN,
  dragToScroll,
  facing,
  fovFor,
  scrollMax,
  scrollToShow,
  stepOpen,
  thumb,
} from "./view";

describe("fovFor", () => {
  it("横長の画面では縦 56°", () => {
    expect(fovFor(16 / 9)).toBeCloseTo(56, 9);
    expect(fovFor(1)).toBeCloseTo(56, 9);
  });
  it("縦長の画面では、メインモニターの幅が収まるように広げる", () => {
    expect(fovFor(0.5)).toBeCloseTo((2 * Math.atan(0.68) * 180) / Math.PI, 9);
    expect(fovFor(0.5)).toBeGreaterThan(56);
  });
});

describe("facing", () => {
  it("右にあるモニターへは右(yaw が負)、上にあるモニターへは上を向く", () => {
    expect(facing({ u: R / 2, v: R / 5 })).toEqual({ yaw: -0.5, pitch: 0.2 });
    expect(facing({ u: 0, v: 0 })).toEqual({ yaw: -0, pitch: 0 });
  });
});

describe("stepOpen", () => {
  it("target へ、残りの 18% ずつ近づく", () => {
    expect(stepOpen(0, 1, false)).toBeCloseTo(0.18, 9);
    expect(stepOpen(0.5, 1, false)).toBeCloseTo(0.59, 9);
    expect(stepOpen(1, 0, false)).toBeCloseTo(0.82, 9);
  });
  it("ほぼ着いたら target にそろえる", () => {
    expect(stepOpen(0.9981, 1, false)).toBe(1);
    expect(stepOpen(0.0019, 0, false)).toBe(0);
    expect(stepOpen(0.997, 1, false)).not.toBe(1);
    expect(stepOpen(0.003, 0, false)).not.toBe(0);
    expect(stepOpen(0.002, 0, false)).not.toBe(0); // 差がちょうど 0.002 ならまだ着いていない
  });
  it("動きを減らす設定なら一気に移す", () => {
    expect(stepOpen(0, 1, true)).toBe(1);
    expect(stepOpen(1, 0, true)).toBe(0);
  });
});

describe("dragToScroll", () => {
  it("上へのドラッグで下へスクロールする", () => {
    expect(dragToScroll(-100, 56, 1000)).toBeGreaterThan(0);
    expect(dragToScroll(100, 56, 1000)).toBeCloseTo(-dragToScroll(-100, 56, 1000), 9);
  });
  it("画面の高さがモニターの高さと同じ角度なら、画面 1px が canvas の PANEL_H / 画面の高さ px", () => {
    const fov = (2 * (MAIN_HH / R) * 180) / Math.PI; // モニターがちょうど画面の高さになる画角
    expect(dragToScroll(-1, fov, 840)).toBeCloseTo(PANEL_H / 840, 9);
  });
  it("画角が広いほど、同じドラッグで大きく動く", () => {
    const expected =
      (100 * PANEL_H * Math.tan((28 * Math.PI) / 180)) / (1000 * Math.tan(MAIN_HH / R));
    expect(dragToScroll(-100, 56, 1000)).toBeCloseTo(expected, 9);
  });
});

describe("scrollMax", () => {
  it("下に 60 空けて収まる中身は、スクロールしない", () => {
    expect(scrollMax(0)).toBe(0);
    expect(scrollMax(VIEW_BOTTOM - 60)).toBe(0);
  });
  it("収まらない中身は、一番下で MONITOR タグの高さぶん下が空く", () => {
    expect(scrollMax(VIEW_BOTTOM - 59)).toBe(TAG_MARGIN - 59);
    expect(scrollMax(VIEW_BOTTOM + 500)).toBe(500 + TAG_MARGIN);
  });
  it("余白は、左下のタグ(面取り 170 + 帯 60√2)より大きい", () => {
    expect(TAG_MARGIN).toBeGreaterThan(170 + 60 * Math.SQRT2);
    expect(TAG_MARGIN).toBeLessThan(300);
  });
});

describe("thumb", () => {
  it("つまみの長さは、見える範囲と中身全体の比", () => {
    expect(thumb(270, 1000, 0, 1000)).toEqual([270, 500]);
    expect(thumb(270, 1000, 0, 3000)).toEqual([270, 250]);
  });
  it("スクロール量に比例して動き、最後まで行くとバーの下端に着く", () => {
    expect(thumb(270, 1000, 500, 1000)).toEqual([520, 500]);
    expect(thumb(270, 1000, 1000, 1000)).toEqual([770, 500]);
  });
});

describe("scrollToShow", () => {
  // 見える範囲(250〜1656)の真ん中は 953
  const at = (y: number): [number, number][] => [
    [100, y - 30],
    [300, y - 30],
    [200, y + 60],
  ];
  it("位置の決まっていないボタン(点がない)は、スクロールしない", () => {
    expect(scrollToShow([], 2000)).toBe(0);
  });
  it("多角形の中心が、見える範囲の真ん中に来る量を返す", () => {
    expect(scrollToShow(at(1500), 2000)).toBe(547);
    expect(scrollToShow(at(953.5), 2000)).toBe(0.5);
  });
  it("もう見えている位置より上へは戻さず、最大量も越えない", () => {
    expect(scrollToShow(at(400), 2000)).toBe(0);
    expect(scrollToShow(at(1500), 300)).toBe(300);
  });
});
