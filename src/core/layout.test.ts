import { beforeEach, describe, expect, it } from "vite-plus/test";
import { inPolygon } from "./hit";
import * as L from "./layout";

describe("メインのボタン", () => {
  it("番号 0〜5 の順に、英語と日本語の名前を持つ", () => {
    expect(L.SECTIONS).toEqual([
      ["PROFILE", "自己紹介"],
      ["WORKS", "制作物"],
      ["CAREER", "キャリア"],
      ["OUTPUT", "アウトプット"],
      ["CONTACT", "連絡先"],
      ["SKILL", "スキル"],
    ]);
  });
  it("セクションごとに 1 つ、左右交互に並ぶ", () => {
    expect(L.MAIN_BUTTONS.map((b) => [b.i, b.name, b.jp])).toEqual(
      L.SECTIONS.map(([name, jp], i) => [i, name, jp]),
    );
    expect(L.MAIN_BUTTONS.map((b) => b.tx)).toEqual([385, 1055, 385, 1055, 385, 1055]);
  });
  it("右の列は半段下がり、同じ列は 1 段ずつ下がる", () => {
    expect(L.MAIN_BUTTONS.map((b) => b.ty)).toEqual([765, 898, 1031, 1164, 1297, 1430]);
  });
  it("矢羽根の先が相手の列のへこみに入り、形は重ならない", () => {
    const [left, right] = L.MAIN_BUTTONS;
    expect(left.pts).toEqual([
      [84, 650],
      [638, 650],
      [768, 765],
      [638, 880],
      [84, 880],
    ]);
    expect(right.pts).toEqual([
      [1356, 783],
      [802, 783],
      [672, 898],
      [802, 1013],
      [1356, 1013],
    ]);
    // 左の先端のすぐ内側は左のボタンだけ、右の先端のすぐ内側は右のボタンだけ
    expect(L.MAIN_BUTTONS.filter((b) => inPolygon(b.pts, 760, 765)).map((b) => b.i)).toEqual([0]);
    expect(L.MAIN_BUTTONS.filter((b) => inPolygon(b.pts, 680, 898)).map((b) => b.i)).toEqual([1]);
  });
  it("canvas の中に収まる", () => {
    for (const [x, y] of L.MAIN_BUTTONS.flatMap((b) => b.pts)) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(L.MAIN_W);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(L.PANEL_H);
    }
  });
});

describe("制作物の六角形", () => {
  // テストの中で作る(describe の直下で作ると、どのテストが確かめた計算なのかを mutator がたどれない)
  let hexes: ReturnType<typeof L.workHexes>, xs: number[], ys: number[];
  beforeEach(() => {
    hexes = L.workHexes(6);
    xs = hexes.flatMap((w) => w.pts.map((p) => p[0]));
    ys = hexes.flatMap((w) => w.pts.map((p) => p[1]));
  });
  it("左端 60 からスクロールバー手前 1610 までを、2 列でちょうど使う", () => {
    expect(hexes).toHaveLength(6);
    expect(Math.min(...xs)).toBeCloseTo(60, 6);
    expect(Math.max(...xs)).toBeCloseTo(1610, 6);
  });
  it("上端は 300、下端は worksBottom", () => {
    expect(Math.min(...ys)).toBeCloseTo(300, 6);
    expect(Math.max(...ys)).toBeCloseTo(L.worksBottom(6), 6);
  });
  it("作品が奇数個でも、下端は最後の六角形の下の辺", () => {
    const last = Math.max(...L.workHexes(5).flatMap((w) => w.pts.map((p) => p[1])));
    expect(L.worksBottom(5)).toBeCloseTo(last, 6);
  });
  it("頂点は中心から HEX_R の距離に 6 つ", () => {
    for (const { cx, cy, pts } of hexes) {
      expect(pts).toHaveLength(6);
      for (const [x, y] of pts) expect(Math.hypot(x - cx, y - cy)).toBeCloseTo(L.HEX_R, 6);
    }
  });
  it("隣り合う六角形は、辺と辺の間に HEX_GAP だけ空けて噛み合う", () => {
    const dist = (a: number, b: number) =>
      Math.hypot(hexes[a].cx - hexes[b].cx, hexes[a].cy - hexes[b].cy);
    for (const [a, b] of [
      [0, 1], // 右下の隣
      [1, 2], // 左下の隣
      [0, 2], // 真下の隣
      [3, 5],
    ])
      expect(dist(a, b)).toBeCloseTo(2 * L.HEX_HH + L.HEX_GAP, 2);
  });
});

describe("subButtons", () => {
  it("ふつうのセクションは戻るボタンだけ", () => {
    expect(L.subButtons(3, 4)).toEqual([{ i: 3, pts: L.BACK }]);
    expect(L.subButtons(L.DETAIL + 2, 4)).toEqual([{ i: L.DETAIL + 2, pts: L.BACK }]);
  });
  it("制作物は、戻るボタンのあとに作品の詳細を開く六角形が並ぶ", () => {
    const btns = L.subButtons(L.WORKS, 4);
    expect(btns[0]).toEqual({ i: L.WORKS, pts: L.BACK });
    expect(btns.slice(1)).toEqual(
      L.workHexes(4).map((w, k) => ({ i: L.DETAIL + k, pts: w.pts, scrolls: true })),
    );
  });
  it("詳細の番号はセクションの番号と重ならない", () => {
    expect(L.DETAIL).toBe(L.SECTIONS.length);
    expect(L.SECTIONS[L.WORKS][0]).toBe("WORKS");
  });
});
