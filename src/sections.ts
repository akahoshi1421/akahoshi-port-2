import content from "./content.json";
import { type Pt, SKILL_STEPS } from "./core/layout";
import { type Ctx, box, prose, stroke, text } from "./draw";
import { image } from "./image";

// 各セクションの中身。文章と画像は content.json から読む。
// スクロール量の計算に使うので、描いた中身の下端の y を返す

// 自己紹介: 左に画像 2 枚(縦長の画像と、その左上に重なる丸い画像)、右に名前と本文
export function profile(x: Ctx): number {
  const me = content.profile;
  image(x, [120, 470, 520, 1000], me.image);
  const c = new Path2D();
  c.arc(300, 440, 150, 0, 7);
  image(x, [150, 290, 300, 300], me.icon, c);
  text(x, me.name, 720, 400, 76, "left", 840);
  return Math.max(1470, prose(x, me.text, [720, 520, 840], 50));
}

// キャリア: 年表。1 件ごとに、年・見出し・説明(3 行まで収まる)
export function career(x: Ctx): number {
  const bottom = 270 + content.career.length * 290;
  stroke(x, [
    [200, 356],
    [200, bottom],
  ]);
  x.lineWidth = 5;
  x.beginPath();
  x.arc(200, 330, 26, 0, 7);
  x.stroke();
  content.career.forEach((row, i) => {
    const y = 470 + i * 290;
    stroke(x, [
      [200, y + 70],
      [270, y],
      [330, y],
    ]);
    text(x, row.year, 350, y + 4, 84);
    text(x, row.title, 640, y + 4, 52, "left", 940);
    prose(x, [row.text], [640, y + 78, 940], 38);
  });
  return bottom;
}

// アウトプットのカード 1 枚: 斜線の見出し帯と、記事の OGP 画像(1200×630)
function card(x: Ctx, cx: number, cy: number, url: string): void {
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
  image(x, [cx + 30, cy + 100, w - 60, ((w - 60) * 630) / 1200], url);
}

// アウトプット: カードを 2 列で
export function output(x: Ctx): number {
  content.output.forEach((o, i) => card(x, 100 + (i % 2) * 755, 290 + (i >> 1) * 510, o.image));
  return 260 + Math.ceil(content.output.length / 2) * 510;
}

// 連絡先: 噛み合う 3 つのブロック [形, 文字の x, 文字の y]
// ponytail: ブロックの形を 3 つぶんしか決めていないので、4 件目からは出ない。増やすなら並べ方を決める
// prettier-ignore
const LINKS: [Pt[], number, number][] = [
  [[[500, 320], [1180, 320], [1180, 640], [1010, 810], [670, 810], [500, 640]], 840, 520],
  [[[120, 880], [560, 880], [780, 1100], [780, 1440], [120, 1440]], 430, 1180],
  [[[1560, 880], [1120, 880], [900, 1100], [900, 1440], [1560, 1440]], 1250, 1180],
];
export function contact(x: Ctx): number {
  content.contact.slice(0, LINKS.length).forEach(({ name }, i) => {
    const [pts, tx, ty] = LINKS[i];
    box(x, pts);
    text(x, name, tx, ty, 72, "center", 400);
  });
  return 1440;
}

// スキル: 名前と、SKILL_STEPS マスのうち level マスを塗るゲージ
function gauge(x: Ctx, y: number, n: number): void {
  x.lineWidth = 4;
  for (let j = 0; j < SKILL_STEPS; j++) {
    if (j < n) x.fillRect(130 + j * 104, y + 50, 90, 60);
    else x.strokeRect(130 + j * 104, y + 50, 90, 60);
  }
}
export function skill(x: Ctx): number {
  content.skill.forEach(({ name, level }, i) => {
    text(x, name, 130, 380 + i * 220, 60);
    gauge(x, 380 + i * 220, level);
  });
  return 270 + content.skill.length * 220;
}
