import { describe, expect, it } from "vite-plus/test";
import { wrap } from "./text";

// 1 文字の幅を 10 とする
const measure = (t: string): number => Array.from(t).length * 10;

describe("wrap", () => {
  it("幅に収まるぶんずつ行に分ける。ちょうど収まる行は折らない", () => {
    expect(wrap("あいうえおかきく", 30, measure)).toEqual(["あいう", "えおか", "きく"]);
    expect(wrap("あいう", 30, measure)).toEqual(["あいう"]);
  });
  it("句読点や閉じ括弧は行頭に送らず、前の行の末尾にぶら下げる", () => {
    expect(wrap("あいう。えお", 30, measure)).toEqual(["あいう。", "えお"]);
    expect(wrap("あいう」、えお", 30, measure)).toEqual(["あいう」、", "えお"]);
  });
  it("1 文字も収まらない幅でも、1 行に 1 文字は置く", () => {
    expect(wrap("あい", 5, measure)).toEqual(["あ", "い"]);
  });
  it("空の文字列は空の 1 行", () => {
    expect(wrap("", 30, measure)).toEqual([""]);
  });
  it("サロゲートペアの文字を途中で分けない", () => {
    expect(wrap("𠮷野家𠮷", 20, measure)).toEqual(["𠮷野", "家𠮷"]);
  });
});
