import { describe, expect, it } from "vite-plus/test";
import { buttonAt, inPolygon } from "./hit";
import { DETAIL, MAIN_BUTTONS, type Pt, VIEW_TOP, WORKS, subButtons, workHexes } from "./layout";

describe("inPolygon", () => {
  const square: Pt[] = [
    [10, 10],
    [30, 10],
    [30, 30],
    [10, 30],
  ];
  it("中の点は true、外の点は false", () => {
    expect(inPolygon(square, 20, 20)).toBe(true);
    for (const [x, y] of [
      [5, 20],
      [35, 20],
      [20, 5],
      [20, 35],
    ])
      expect(inPolygon(square, x, y)).toBe(false);
  });
  it("辺のすぐ内側と外側を区別する", () => {
    expect(inPolygon(square, 10.01, 20)).toBe(true);
    expect(inPolygon(square, 9.99, 20)).toBe(false);
    expect(inPolygon(square, 29.99, 20)).toBe(true);
    expect(inPolygon(square, 30.01, 20)).toBe(false);
  });
  it("斜めの辺では、その高さでの辺の位置で決まる", () => {
    const tri: Pt[] = [
      [0, 0],
      [40, 0],
      [0, 40],
    ];
    expect(inPolygon(tri, 29, 10)).toBe(true);
    expect(inPolygon(tri, 31, 10)).toBe(false);
    expect(inPolygon(tri, 9, 30)).toBe(true);
    expect(inPolygon(tri, 11, 30)).toBe(false);
  });
  it("へこんだ形のへこみは外", () => {
    const notch: Pt[] = [
      [0, 0],
      [40, 0],
      [20, 20],
      [40, 40],
      [0, 40],
    ];
    expect(inPolygon(notch, 35, 20)).toBe(false);
    expect(inPolygon(notch, 10, 20)).toBe(true);
    expect(inPolygon(notch, 35, 3)).toBe(true);
  });
});

describe("buttonAt", () => {
  it("メインのボタンは、文字の位置を押すとそのボタンになる", () => {
    for (const b of MAIN_BUTTONS) expect(buttonAt(MAIN_BUTTONS, b.tx, b.ty, 0)).toBe(b);
  });
  it("どのボタンでもない場所は null", () => {
    expect(buttonAt(MAIN_BUTTONS, 720, 300, 0)).toBeNull();
  });

  const btns = subButtons(WORKS, { works: 6, output: [], contact: [], links: [] });
  const hex = workHexes(6)[4]; // スクロールしないと見えない位置の六角形
  it("戻るボタンはスクロールしても動かない", () => {
    expect(buttonAt(btns, 1300, 150, 0)).toBe(btns[0]);
    expect(buttonAt(btns, 1300, 150, 900)).toBe(btns[0]);
  });
  it("六角形は中身と一緒にスクロールする", () => {
    expect(buttonAt(btns, hex.cx, hex.cy, 0)?.i).toBe(DETAIL + 4);
    expect(buttonAt(btns, hex.cx, hex.cy - 700, 700)?.i).toBe(DETAIL + 4);
    expect(buttonAt(btns, hex.cx, hex.cy - 700, 0)?.i).not.toBe(DETAIL + 4);
  });
  it("見出しに隠れた六角形は押せない", () => {
    const scroll = hex.cy - VIEW_TOP + 10; // 六角形の中心が、見える範囲の上端より 10 上に来る
    expect(buttonAt(btns, hex.cx, VIEW_TOP - 10, scroll)).toBeNull();
    expect(buttonAt(btns, hex.cx, VIEW_TOP, scroll - 10)).toBeNull(); // 上端ちょうどは範囲の外
    expect(buttonAt(btns, hex.cx, VIEW_TOP + 1, scroll - 11)?.i).toBe(DETAIL + 4);
  });
});
