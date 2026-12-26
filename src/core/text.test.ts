import { describe, expect, it } from "vite-plus/test";
import { chips, fit, wrap } from "./text";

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
  it("改行では、幅に収まっていても行を変える。続きはまた幅で折る", () => {
    expect(wrap("あい\nうえおかき", 30, measure)).toEqual(["あい", "うえお", "かき"]);
  });
  it("改行が続くところは空の行になる。改行の直後の句読点は、前の行にぶら下げない", () => {
    expect(wrap("あ\n\nい", 30, measure)).toEqual(["あ", "", "い"]);
    expect(wrap("あいう\n。え", 30, measure)).toEqual(["あいう", "。え"]);
  });
});

describe("fit", () => {
  it("収まる文字列はそのまま。ちょうど収まるものも削らない", () => {
    expect(fit("あいう", 40, measure)).toBe("あいう");
    expect(fit("あいう", 30, measure)).toBe("あいう");
  });
  it("収まらなければ、「…」を含めて収まるところまで削る", () => {
    expect(fit("あいうえお", 40, measure)).toBe("あいう…");
    expect(fit("あいうえ", 39, measure)).toBe("あい…");
  });
  it("1 文字も入らない幅なら「…」だけ", () => {
    expect(fit("あいう", 10, measure)).toBe("…");
    expect(fit("あいう", 0, measure)).toBe("…");
  });
  it("サロゲートペアの文字を途中で分けない", () => {
    expect(fit("𠮷野家", 30, measure)).toBe("𠮷野家");
    expect(fit("𠮷野家𠮷", 30, measure)).toBe("𠮷野…");
  });
});

describe("chips", () => {
  const s = { min: 50, pad: 5, gap: 10, limits: [200] };
  const widths = (rows: { w: number }[][]): number[][] => rows.map((row) => row.map((c) => c.w));

  it("枠は文字の幅に左右の余白を足した幅。ただし min より狭くしない", () => {
    expect(chips(["あ", "あいうえ", "あいうえおか"], s, measure)).toEqual([
      [
        { label: "あ", w: 50 },
        { label: "あいうえ", w: 50 },
        { label: "あいうえおか", w: 70 },
      ],
    ]);
  });
  it("間隔を入れて段の上限にちょうど収まるタグは同じ段、越えるタグは次の段", () => {
    const fits = ["あ", "あ", "あいうえおかき"]; // 50 + 10 + 50 + 10 + 80 = 200
    expect(widths(chips(fits, s, measure))).toEqual([[50, 50, 80]]);
    const over = ["あ", "あ", "あいうえおかきく"]; // 50 + 10 + 50 + 10 + 90 = 210
    expect(widths(chips(over, s, measure))).toEqual([[50, 50], [90]]);
    expect(widths(chips([...over, "あ", "あ", "あ"], s, measure))).toEqual([
      [50, 50],
      [90, 50],
      [50, 50],
    ]);
  });
  it("1 つで段の上限を越えるタグは、上限に収まるように省略する", () => {
    const long = "あ".repeat(30);
    expect(chips([long], s, measure)).toEqual([[{ label: `${"あ".repeat(18)}…`, w: 200 }]]);
    // 余白が広ければ、そのぶん文字を多く削る
    const wide = { ...s, pad: 10 };
    expect(chips([long], wide, measure)).toEqual([[{ label: `${"あ".repeat(17)}…`, w: 200 }]]);
    expect(widths(chips(["あ", long, "あ"], s, measure))).toEqual([[50], [200], [50]]);
  });
  it("段ごとに上限を変えられる。足りない段は最後の値を使う", () => {
    const t = { ...s, limits: [200, 100] };
    const long = "あ".repeat(12); // 130
    expect(chips(["あ", "あいうえおかきくけこさ", long, long], t, measure)).toEqual([
      [
        { label: "あ", w: 50 },
        { label: "あいうえおかきくけこさ", w: 120 },
      ],
      [{ label: `${"あ".repeat(8)}…`, w: 100 }],
      [{ label: `${"あ".repeat(8)}…`, w: 100 }],
    ]);
  });
  it("次の段へ送るタグは、送った先の上限で作り直す(その先の段の上限は使わない)", () => {
    const t = { ...s, limits: [200, 100, 60] };
    expect(chips(["あいうえおかきく", "あ".repeat(12)], t, measure)).toEqual([
      [{ label: "あいうえおかきく", w: 90 }],
      [{ label: `${"あ".repeat(8)}…`, w: 100 }],
    ]);
  });
  it("タグがなければ空の 1 段", () => {
    expect(chips([], s, measure)).toEqual([[]]);
  });
});
