import content from "./content.json";
import {
  type Button,
  CARD_H,
  CARD_W,
  CONTACT_BLOCKS,
  LINK,
  type Pt,
  SKILL_STEPS,
  cardAt,
  cardsBottom,
} from "./core/layout";
import { type Ctx, box, hits, prose, ring, stroke, text, tint } from "./draw";
import { image } from "./image";
import type { Panel } from "./panel";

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

// キャリア: 年表。1 件ごとに、年・見出し・説明。行の高さは説明の長さで決まり、説明のない行は詰める
export function career(x: Ctx): number {
  x.lineWidth = 5;
  x.beginPath();
  x.arc(200, 330, 26, 0, 7);
  x.stroke();
  let y = 470, // いま描く行の、年と見出しの高さ
    last = y;
  for (const row of content.career) {
    stroke(x, [
      [200, y + 70],
      [270, y],
      [330, y],
    ]);
    text(x, row.year, 350, y + 4, 84);
    text(x, row.title, 640, y + 4, 52, "left", 940);
    last = y;
    y = row.text ? prose(x, [row.text], [640, y + 78, 940], 38) + 50 : y + 150;
  }
  stroke(x, [
    [200, 356],
    [200, last + 90],
  ]);
  return y - 50;
}

// 記事の OGP 画像。scripts/ogp.ts が取って src/ogp/ に置いたもので、ファイル名は記事の id。
// id の画像がなければ ""(枠だけが出る)
const OGP = import.meta.glob<string>("./ogp/*", { eager: true, query: "?url", import: "default" });
const ogpUrl = (id: string): string =>
  Object.entries(OGP).find(([path]) => path.startsWith(`./ogp/${id}.`))?.[1] ?? "";

// アウトプットのカード 1 枚: 斜線の見出し帯と、記事の OGP 画像(1200×630)。押すと記事を開く
function card(x: Ctx, [cx, cy]: Pt, url: string): void {
  x.lineWidth = 5;
  x.strokeRect(cx, cy, CARD_W, CARD_H);
  x.strokeRect(cx, cy, CARD_W, 70);
  x.save();
  x.beginPath();
  x.rect(cx, cy, CARD_W, 70);
  x.clip();
  for (let k = -70; k < CARD_W; k += 24) {
    const line: Pt[] = [
      [cx + k, cy + 70],
      [cx + k + 70, cy],
    ];
    stroke(x, line, 4);
  }
  x.restore();
  image(x, [cx + 30, cy + 100, CARD_W - 60, ((CARD_W - 60) * 630) / 1200], url);
}

// リンクのボタンに、ホバーとキーボードのフォーカスの印を重ねる
function marks(x: Ctx, p: Panel, b: Button): void {
  if (p.hover === b) tint(x, b.pts);
  if (p.focus === b) ring(x, b.pts);
}

// アウトプット: カードを 2 列で
export function output(x: Ctx, p: Panel): number {
  content.output.forEach((o, k) => {
    card(x, cardAt(k), ogpUrl(o.id));
    marks(x, p, p.btns[k + 1]); // btns の先頭は戻るボタン
  });
  return cardsBottom(content.output.length);
}

// 連絡先: 噛み合うブロック。押すとリンク先を開く
export function contact(x: Ctx, p: Panel): number {
  content.contact.slice(0, CONTACT_BLOCKS.length).forEach(({ name }, k) => {
    const { pts, tx, ty } = CONTACT_BLOCKS[k];
    box(x, pts, hits(p.hover, LINK + k));
    text(x, name, tx, ty, 72, "center", 400);
    if (hits(p.focus, LINK + k)) ring(x, pts);
  });
  return 1440;
}

// スキル: 名前と、SKILL_STEPS マスのうち level マスを塗るゲージ
const SKILL_TICK = 5; // 目盛りの間隔(マスの数)
function gauge(x: Ctx, y: number, n: number): void {
  x.lineWidth = 4;
  for (let j = 0; j < SKILL_STEPS; j++) {
    if (j < n) x.fillRect(130 + j * 104, y + 50, 90, 60);
    else x.strokeRect(130 + j * 104, y + 50, 90, 60);
  }
  // 目盛り: SKILL_TICK マスごとに、マスの境目の下へ短い線と数字を書く
  for (let v = 0; v <= SKILL_STEPS; v += SKILL_TICK) {
    x.fillRect(121 + v * 104, y + 116, 4, 14);
    text(x, String(v), 123 + v * 104, y + 150, 28, "center");
  }
}
export function skill(x: Ctx): number {
  // level の基準。主役ではないので、小さい白文字で先頭に 1 項目ずつ書く(prose は白で書く)
  let top = 310;
  for (const line of content.skillCriteria) top = prose(x, [line], [130, top, 1420], 30) + 26;
  content.skill.forEach(({ name, level }, i) => {
    const y = top + 60 + i * 220;
    text(x, name, 130, y, 60);
    gauge(x, y, level);
  });
  return top + 4 + content.skill.length * 220; // 最後の行の目盛りの数字の下端
}
