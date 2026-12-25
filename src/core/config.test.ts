import { describe, expect, it } from "vite-plus/test";
import { R, at, onCell, onSphere } from "./config";

// 誤差の範囲で等しい点
const near = (p: number[]) => p.map((v) => expect.closeTo(v, 6));
const lon = ([x, , z]: number[]) => Math.atan2(x, -z);
const lat = ([x, y, z]: number[]) => Math.asin(y / Math.hypot(x, y, z));

describe("onSphere", () => {
  it("正面は -z、右は +x、上は +y", () => {
    expect(onSphere(0, 0)).toEqual(near([0, 0, -R]));
    expect(onSphere(Math.PI / 2, 0)).toEqual(near([R, 0, 0]));
    expect(onSphere(0, Math.PI / 2)).toEqual(near([0, R, 0]));
  });
  it("経度と緯度を両方ずらした点", () => {
    expect(onSphere(Math.PI / 6, Math.PI / 3, 2)).toEqual(
      near([0.5, Math.sqrt(3), -Math.sqrt(3) / 2]),
    );
  });
});

describe("at", () => {
  it("方位と仰角を度で受け取る", () => {
    expect(at(90, 0)).toEqual(near([R, 0, 0]));
    expect(at(0, 90)).toEqual(near([0, R, 0]));
  });
  it("tilt で全体を上へ傾ける", () => {
    expect(at(0, 0, 30)).toEqual(near([0, R / 2, (-R * Math.sqrt(3)) / 2]));
    expect(at(0, 60, 30)).toEqual(near([0, R, 0]));
    expect(at(90, 0, 30)).toEqual(near([R, 0, 0]));
  });
});

describe("onCell", () => {
  const u = 40,
    v = 50;
  it("中心は (u, v) の経度・緯度で、球面のわずかに手前", () => {
    const c = onCell(u, v, 0, 0, 1);
    expect(lon(c)).toBeCloseTo(u / R, 9);
    expect(lat(c)).toBeCloseTo(v / R, 9);
    expect(Math.hypot(...c)).toBeCloseTo(R - 0.5, 9);
  });
  it("左右の辺は経線に一致する(高さによらず経度が同じ)", () => {
    const right = [-30, 0, 30].map((y) => lon(onCell(u, v, 20, y, 1)));
    expect(right[0]).toBeCloseTo(right[1], 9);
    expect(right[2]).toBeCloseTo(right[1], 9);
    expect(right[1]).toBeCloseTo(u / R + 20 / (R * Math.cos(v / R)), 9); // 中心の緯度で幅が合う
    expect(lon(onCell(u, v, -20, 0, 1))).toBeCloseTo(u / R - 20 / (R * Math.cos(v / R)), 9);
  });
  it("上下の辺は緯線に一致する(横の位置によらず緯度が同じ)", () => {
    const top = [-20, 0, 20].map((x) => lat(onCell(u, v, x, 30, 1)));
    expect(top[0]).toBeCloseTo(top[1], 9);
    expect(top[2]).toBeCloseTo(top[1], 9);
    expect(top[1]).toBeCloseTo((v + 30) / R, 9);
  });
  it("開き具合 t で、中央の緯線から上下に伸び縮みする", () => {
    expect(lat(onCell(u, v, 0, 30, 0.5))).toBeCloseTo((v + 15) / R, 9);
    expect(lat(onCell(u, v, 0, -30, 0.5))).toBeCloseTo((v - 15) / R, 9);
    expect(lon(onCell(u, v, 20, 30, 0.5))).toBeCloseTo(lon(onCell(u, v, 20, 30, 1)), 9);
  });
});
