import { describe, expect, it } from "vite-plus/test";
import { R, at } from "./config";
import { type Band, bandTris, scaleMarks } from "./scale";

const { bands, labels } = scaleMarks();
const label = (txt: string, el: number) => labels.find((l) => l[0] === txt && l[2] === el);
// 仰角 e から上へ伸びる、方位 az の目盛り
const tick = (az: number, e: number) =>
  bands.find((b) => b[2] === e && Math.abs((b[0] + b[1]) / 2 - az) < 1e-9 && b[1] - b[0] < 1);

describe("方位の目盛り", () => {
  it("正面が 135° で、左に E、右に S が来る", () => {
    expect(label("E", -2.3)![1]).toBe(-45);
    expect(label("S", -2.3)![1]).toBe(45);
    expect(label("N", -2.3)![1]).toBe(-135);
    expect(label("W", -2.3)![1]).toBe(135);
    expect(label("130", -1.6)![1]).toBe(-5);
    expect(label("140", -1.6)![1]).toBe(5);
    expect(label("000", -1.6)).toBeUndefined(); // 東西南北は数字ではなく文字
  });
  it("東西南北は大きい文字、数字は 3 桁で小さい文字", () => {
    expect(label("E", -2.3)).toEqual(["E", -45, -2.3, 2.8, 0]);
    expect(label("050", -1.6)).toEqual(["050", -85, -1.6, 1.5, 0]);
  });
  it("目盛りは、東西南北 > 数字つき > それ以外の順に長い", () => {
    const length = (az: number) => tick(az, 0)![3];
    expect(length(-45)).toBeCloseTo(2.2, 9); // E
    expect(length(-35)).toBeCloseTo(1.3, 9); // 100
    expect(length(-40)).toBeCloseTo(0.7, 9); // 095
    expect(tick(0, 0)).toBeDefined(); // 正面(135°)にも目盛りがある
  });
  it("水平線と上下 ±35° は 5° ごとの目盛りと 10° ごとの文字", () => {
    for (const e of [0, 35, -35]) {
      expect(bands.filter((b) => b[2] === e && b[4] === 0)).toHaveLength(72);
      expect(labels.filter((l) => l[2] < e && l[2] > e - 3 && l[4] === 0)).toHaveLength(36);
      expect(bands).toContainEqual([-180, 180, e - 0.09, e + 0.09, 0]); // 輪の線
    }
  });
  it("±70° は経線が詰まるので、15° ごとの目盛りと 30° ごとの文字に間引く", () => {
    for (const e of [70, -70]) {
      expect(bands.filter((b) => b[2] === e)).toHaveLength(24);
      expect(labels.filter((l) => l[2] < e && l[2] > e - 3)).toHaveLength(12);
      expect(label("E", e - 2.3)).toBeDefined();
    }
  });
  it("高い輪ほど、目盛りの経度の幅を広げて太さをそろえる", () => {
    const width = (e: number) => tick(-45, e)![1] - tick(-45, e)![0];
    expect(width(0)).toBeCloseTo(0.18, 9);
    expect(width(70)).toBeCloseTo(0.18 / Math.cos((70 * Math.PI) / 180), 9);
  });
});

describe("相対高さの目盛り", () => {
  it("±30、±40、±50 に、正面の左右へ渡した線と両端の数字を置く", () => {
    for (const e of [30, 40, 50, -30, -40, -50]) {
      expect(bands).toContainEqual([-12, 12, -0.09, 0.09, e]);
      expect(labels).toContainEqual([String(e), -15.600000000000001, 0, 1.7, e]);
      expect(labels).toContainEqual([String(e), 15.600000000000001, 0, 1.7, e]);
    }
  });
  it("両端の短い線は、上の目盛りでは下向き、下の目盛りでは上向き", () => {
    expect(bands).toContainEqual([12 - 0.09, 12 + 0.09, -0.9, 0, 30]);
    expect(bands).toContainEqual([-12 - 0.09, -12 + 0.09, 0, 0.9, -30]);
  });
  it("全部で帯 287 本、文字 144 個", () => {
    expect(bands).toHaveLength(287);
    expect(labels).toHaveLength(144);
  });
});

describe("bandTris", () => {
  it("狭い帯は三角形 2 枚", () => {
    const band: Band = [-1, 1, 2, 3, 0];
    const [A, B, C, D] = [at(-1, 2), at(1, 2), at(1, 3), at(-1, 3)];
    expect(bandTris(band, 0)).toEqual([...A, ...B, ...C, ...A, ...C, ...D]);
  });
  it("広い帯は 2° ごとに分けて球面に沿わせる", () => {
    const tris = bandTris([10, 15, 0, 1, 0], 0);
    expect(tris).toHaveLength(3 * 18);
    expect(tris.slice(0, 3)).toEqual(at(10, 0));
    expect(tris.slice(18, 21)).toEqual(at(10 + 5 / 3, 0));
    expect(tris.slice(36 + 6, 36 + 9)).toEqual(at(15, 1));
    for (let i = 0; i < tris.length; i += 3)
      expect(Math.hypot(...tris.slice(i, i + 3))).toBeCloseTo(R, 9);
  });
  it("pad は外周だけを広げ、分割の境目はずらさない", () => {
    const tris = bandTris([0, 4, 0, 1, 0], 0.5);
    expect(tris.slice(0, 3)).toEqual(at(-0.5, -0.5));
    expect(tris.slice(3, 6)).toEqual(at(2, -0.5));
    expect(tris.slice(15, 18)).toEqual(at(-0.5, 1.5));
    expect(tris.slice(18, 21)).toEqual(at(2, -0.5));
    expect(tris.slice(18 + 6, 18 + 9)).toEqual(at(4.5, 1.5));
  });
  it("tilt を渡すと、帯ごと上へ傾く", () => {
    expect(bandTris([-1, 1, 0, 1, 30], 0).slice(0, 3)).toEqual(at(-1, 0, 30));
  });
});
