import type { Pt } from "./core/layout";
import { type Ctx, box, stroke, text } from "./draw";
import { bar, image } from "./placeholder";

// 各セクションの中身(いまは仮置き)。スクロール量の計算に使うので、描いた中身の下端の y を返す

// 自己紹介: 左に画像 2 枚(縦長の画像と、その左上に重なる丸い画像)、右に名前と本文
export function profile(x: Ctx): number {
  image(x, [120, 470, 520, 1000], 64);
  const c = new Path2D();
  c.arc(300, 440, 150, 0, 7);
  image(x, [150, 290, 300, 300], 40, "IMAGE", c);
  text(x, "HIROKI AKAHOSHI", 720, 400, 76);
  [760, 820, 700, 780, 640, 800, 560, 790, 720, 810, 660, 500].forEach((w, i) =>
    bar(x, 720, 520 + i * 130, w),
  );
  return 1964;
}

// キャリア: 年表
export function career(x: Ctx): number {
  stroke(x, [
    [200, 356],
    [200, 2300],
  ]);
  x.lineWidth = 5;
  x.beginPath();
  x.arc(200, 330, 26, 0, 7);
  x.stroke();
  for (let i = 0; i < 7; i++) {
    const y = 470 + i * 290;
    stroke(x, [
      [200, y + 70],
      [270, y],
      [330, y],
    ]);
    text(x, "20XX", 350, y + 4, 84);
    bar(x, 640, y - 30, 800);
    bar(x, 640, y + 30, 560);
  }
  return 2300;
}

// アウトプットのカード 1 枚: 斜線の見出し帯と、Zenn の OGP 画像(1200×630)
function card(x: Ctx, cx: number, cy: number): void {
  const w = 725;
  x.lineWidth = 5;
  x.strokeRect(cx, cy, w, 480);
  x.strokeRect(cx, cy, w, 70);
  x.save();
  x.beginPath();
  x.rect(cx, cy, w, 70);
  x.clip();
  for (let k = -70; k < w; k += 24) {
    const line: Pt[] = [
      [cx + k, cy + 70],
      [cx + k + 70, cy],
    ];
    stroke(x, line, 4);
  }
  x.restore();
  image(x, [cx + 30, cy + 100, w - 60, ((w - 60) * 630) / 1200], 48, "OGP");
}

// アウトプット: カードを 2 列で
export function output(x: Ctx): number {
  for (let i = 0; i < 6; i++) card(x, 100 + (i % 2) * 755, 290 + (i >> 1) * 510);
  return 290 + 2 * 510 + 480;
}

// 連絡先: 噛み合う 3 つのブロック [形, 文字の x, 文字の y]
// prettier-ignore
const LINKS: [Pt[], number, number][] = [
  [[[500, 320], [1180, 320], [1180, 640], [1010, 810], [670, 810], [500, 640]], 840, 520],
  [[[120, 880], [560, 880], [780, 1100], [780, 1440], [120, 1440]], 430, 1180],
  [[[1560, 880], [1120, 880], [900, 1100], [900, 1440], [1560, 1440]], 1250, 1180],
];
export function contact(x: Ctx): number {
  LINKS.forEach(([pts, tx, ty], i) => {
    box(x, pts);
    text(x, "LINK 0" + (i + 1), tx, ty, 72, "center");
  });
  return 1440;
}

// スキル: スケッチがないので仮のゲージ(12 マスのうち n マスを塗る)
function gauge(x: Ctx, y: number, n: number): void {
  x.lineWidth = 4;
  for (let j = 0; j < 12; j++) {
    if (j < n) x.fillRect(130 + j * 104, y + 50, 90, 60);
    else x.strokeRect(130 + j * 104, y + 50, 90, 60);
  }
}
export function skill(x: Ctx): number {
  [10, 8, 7, 5, 4, 9, 6, 3].forEach((n, i) => {
    text(x, "SKILL 0" + (i + 1), 130, 380 + i * 220, 60);
    gauge(x, 380 + i * 220, n);
  });
  return 380 + 7 * 220 + 110;
}
