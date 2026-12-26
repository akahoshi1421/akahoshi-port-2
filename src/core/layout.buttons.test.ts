import { describe, expect, it } from "vite-plus/test";
import { inPolygon } from "./hit";
import * as L from "./layout";

const items: L.Items = {
  works: 4,
  output: ["https://example.com/a", "https://example.com/b", "https://example.com/c"],
  contact: [
    "https://example.com/1",
    "https://example.com/2",
    "https://example.com/3",
    "https://example.com/4",
  ],
  links: [[], ["https://example.com/x", "https://example.com/y"]],
};

describe("subButtons", () => {
  it("ふつうのセクションと、リンクのない作品の詳細は、戻るボタンだけ", () => {
    expect(L.subButtons(0, items)).toEqual([{ i: 0, pts: L.BACK }]);
    expect(L.subButtons(L.DETAIL, items)).toEqual([{ i: L.DETAIL, pts: L.BACK }]);
    expect(L.subButtons(L.DETAIL + 2, items)).toEqual([{ i: L.DETAIL + 2, pts: L.BACK }]);
  });
  it("作品の詳細は、その作品のリンクのボタンが並ぶ。位置は描くときに決まるので、はじめは空", () => {
    expect(L.subButtons(L.DETAIL + 1, items)).toEqual([
      { i: L.DETAIL + 1, pts: L.BACK },
      { i: L.LINK, pts: [], scrolls: true, href: "https://example.com/x" },
      { i: L.LINK + 1, pts: [], scrolls: true, href: "https://example.com/y" },
    ]);
  });
  it("制作物は、戻るボタンのあとに作品の詳細を開く六角形が並ぶ", () => {
    const btns = L.subButtons(L.WORKS, items);
    expect(btns[0]).toEqual({ i: L.WORKS, pts: L.BACK });
    expect(btns.slice(1)).toEqual(
      L.workHexes(4).map((w, k) => ({ i: L.DETAIL + k, pts: w.pts, scrolls: true })),
    );
  });
  it("アウトプットは、カードごとにリンクのボタンが並ぶ", () => {
    const btns = L.subButtons(L.OUTPUT, items);
    expect(btns[0]).toEqual({ i: L.OUTPUT, pts: L.BACK });
    expect(btns.slice(1).map((b) => [b.i, b.href, b.scrolls])).toEqual([
      [L.LINK, "https://example.com/a", true],
      [L.LINK + 1, "https://example.com/b", true],
      [L.LINK + 2, "https://example.com/c", true],
    ]);
    // 3 枚目は 2 段目の左。ボタンの形はカードの四隅
    expect(btns[3].pts).toEqual([
      [100, 800],
      [825, 800],
      [825, 1280],
      [100, 1280],
    ]);
  });
  it("連絡先は、ブロックの形があるぶん(3 件)だけリンクのボタンになる", () => {
    const btns = L.subButtons(L.CONTACT, items);
    expect(btns.slice(1)).toEqual(
      L.CONTACT_BLOCKS.map(({ pts }, k) => ({
        i: L.LINK + k,
        pts,
        scrolls: true,
        href: `https://example.com/${k + 1}`,
      })),
    );
    expect(L.CONTACT_BLOCKS).toHaveLength(3);
  });
  it("番号どうしは重ならない", () => {
    expect(L.DETAIL).toBe(L.SECTIONS.length);
    // 開く元(親): セクションはメイン(-1)、作品の詳細は制作物
    expect(L.SECTIONS.map((_, i) => L.parentOf(i))).toEqual(L.SECTIONS.map(() => -1));
    expect([L.DETAIL, L.DETAIL + 3].map(L.parentOf)).toEqual([L.WORKS, L.WORKS]);
    expect(L.SECTIONS.map(([name]) => name).slice(L.WORKS, L.CONTACT + 1)).toEqual([
      "WORKS",
      "CAREER",
      "OUTPUT",
      "CONTACT",
    ]);
    expect(L.SECTIONS[L.OUTPUT][0]).toBe("OUTPUT");
    expect(L.LINK).toBeGreaterThan(L.DETAIL + 100); // 作品が 100 個あっても、詳細の番号とリンクの番号は重ならない
  });
});

describe("連絡先のブロック", () => {
  it("文字の位置は、自分のブロックの中だけにある", () => {
    L.CONTACT_BLOCKS.forEach(({ tx, ty }, k) => {
      expect(L.CONTACT_BLOCKS.map(({ pts }) => inPolygon(pts, tx, ty))).toEqual(
        L.CONTACT_BLOCKS.map((_, j) => j === k),
      );
    });
  });
});

describe("アウトプットのカード", () => {
  it("2 列に並び、右の列は 755、次の段は 510 ずれる", () => {
    expect([0, 1, 2, 3, 4].map(L.cardAt)).toEqual([
      [100, 290],
      [855, 290],
      [100, 800],
      [855, 800],
      [100, 1310],
    ]);
  });
  it("並びの下端は、最後の段のカードの下の辺", () => {
    expect(L.cardsBottom(1)).toBe(290 + L.CARD_H);
    expect(L.cardsBottom(2)).toBe(290 + L.CARD_H);
    expect(L.cardsBottom(5)).toBe(1310 + L.CARD_H);
  });
});
