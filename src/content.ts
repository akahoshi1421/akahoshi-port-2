import { RED } from './config';
import { type Ctx, type Pt, bar, box, frame, image, ink, poly, stroke, text, withAccent } from './draw';
import type { Button, Panel } from './panel';

// モニターの番号: 0〜5 がセクション、DETAIL 以降が制作物の詳細(DETAIL + 作品番号)
export const SECTIONS = [['PROFILE', '自己紹介'], ['WORKS', '制作物'], ['CAREER', 'キャリア'], ['OUTPUT', 'アウトプット'], ['CONTACT', '連絡先'], ['SKILL', 'スキル']];
export const WORKS = 1;
export const DETAIL = SECTIONS.length;

export const MAIN_W = 1440, SUB_W = 1680, PANEL_H = 1680; // canvas の大きさ
export const VIEW_TOP = 250;                              // サブの中身が見える範囲(見出しの下から枠の下端まで)
const VIEW_BOTTOM = 1656;

type IsOpen = (i: number) => boolean;

// ---------- メイン: 名前と、左右の矢羽根ボタンを半段ずらして噛み合わせたメニュー ----------
const H = 230, PITCH = H + 36, Y0 = 650, CX = 720, K = 48, K2 = 82, XL = 84, XR = 1356;
export const MAIN_BUTTONS = SECTIONS.map(([name, jp], i) => {
  const right = i % 2, t = Y0 + (i >> 1) * PITCH + right * PITCH / 2, b = t + H, c = t + H / 2;
  return {
    i, name, jp, tx: right ? 1055 : 385, ty: c,
    path: right ? poly([[XR, t], [CX + K2, t], [CX - K, c], [CX + K2, b], [XR, b]]) : poly([[XL, t], [CX - K2, t], [CX + K, c], [CX - K2, b], [XL, b]]),
  };
});

export function drawMain(p: Panel, isOpen: IsOpen): void {
  const x = p.ctx;
  frame(x, MAIN_W, PANEL_H, () => {
    x.letterSpacing = '8px';
    text(x, 'HIROKI', 130, 250, 150); text(x, 'AKAHOSHI', 330, 430, 150);
    for (const b of MAIN_BUTTONS) { // 日本語を大きく、その下に英語を小さく
      box(x, b.path, p.hover === b || isOpen(b.i));
      x.letterSpacing = '4px'; text(x, b.jp, b.tx, b.ty - 22, 76, 'center');
      x.letterSpacing = '8px'; text(x, b.name, b.tx + 4, b.ty + 58, 32, 'center');
    }
  });
  p.tex.needsUpdate = true;
}

// ---------- サブ: 見出し、戻るボタン、スクロールする中身 ----------
const BACK = poly([[1180, 90], [1410, 90], [1475, 155], [1410, 220], [1180, 220]]);

// 制作物の六角形。2 列ぶんの幅 3.5r + 隙間が、左端 60 からスクロールバー手前 1610 までに収まる最大の半径にする
const GAP = 26, HEX_R = (1550 - GAP * .866) / 3.5, HEX_HH = HEX_R * Math.sqrt(3) / 2, HEX_PITCH = 2 * HEX_HH + GAP, WORK_COUNT = 6;
const WORK_HEXES = Array.from({ length: WORK_COUNT }, (_, i) => {
  const col = i % 2, cx = 60 + HEX_R + col * (1.5 * HEX_R + GAP * .866), cy = 300 + HEX_HH + (i >> 1) * HEX_PITCH + col * HEX_PITCH / 2;
  return { cx, cy, path: poly([0, 1, 2, 3, 4, 5].map((j): Pt => [cx + HEX_R * Math.cos(j * Math.PI / 3), cy + HEX_R * Math.sin(j * Math.PI / 3)])) };
});

// i 番のモニターのボタン。先頭は必ず戻るボタン。制作物では六角形が詳細を開くボタンになる
export function subButtons(i: number): Button[] {
  const back: Button = { i, path: BACK };
  return i === WORKS ? [back, ...WORK_HEXES.map((w, k) => ({ i: DETAIL + k, path: w.path, scrolls: true }))] : [back];
}

// 各モニターの中身(いまは仮置き)。スクロール量の計算に使うので、描いた中身の下端の y を返す
type Content = (x: Ctx, p: Panel, isOpen: IsOpen) => number;
const CONTENT: Content[] = [
  x => { // 自己紹介: 左に画像 2 枚(縦長の画像と、その左上に重なる丸い画像)、右に名前と本文
    image(x, 120, 470, 520, 1000, 64);
    const c = new Path2D(); c.arc(300, 440, 150, 0, 7); image(x, 150, 290, 300, 300, 40, 'IMAGE', c);
    text(x, 'HIROKI AKAHOSHI', 720, 400, 76);
    [760, 820, 700, 780, 640, 800, 560, 790, 720, 810, 660, 500].forEach((w, i) => bar(x, 720, 520 + i * 130, w));
    return 1964;
  },
  (x, p, isOpen) => { // 制作物: 六角形を 2 列で噛み合わせる。中は画像とタグ。押すと詳細モニターが開く
    WORK_HEXES.forEach(({ cx, cy, path }, i) => {
      box(x, path);
      if (p.hover?.i === DETAIL + i || isOpen(DETAIL + i)) { x.globalAlpha = .22; x.fill(path); x.globalAlpha = 1; } // ホバー中・開いている作品
      text(x, 'WORK 0' + (i + 1), cx, cy - 285, 54, 'center');
      image(x, cx - 260, cy - 235, 520, 292, 44); // 画像(16:9)
      for (let j = 0; j < 5; j++) { // タグ: 上段 3 つ、下段 2 つ
        const tx = cx + (j < 3 ? j - 1 : j - 3.5) * 179, ty = cy + (j < 3 ? 95 : 169);
        x.lineWidth = 3; x.strokeRect(tx - 82, ty, 164, 56); text(x, 'TAG', tx, ty + 30, 30, 'center');
      }
    });
    return 300 + 2 * HEX_HH + (Math.ceil(WORK_COUNT / 2) - .5) * HEX_PITCH;
  },
  x => { // キャリア: 年表
    stroke(x, [[200, 356], [200, 2300]]);
    x.lineWidth = 5; x.beginPath(); x.arc(200, 330, 26, 0, 7); x.stroke();
    for (let i = 0; i < 7; i++) {
      const y = 470 + i * 290;
      stroke(x, [[200, y + 70], [270, y], [330, y]]);
      text(x, '20XX', 350, y + 4, 84); bar(x, 640, y - 30, 800); bar(x, 640, y + 30, 560);
    }
    return 2300;
  },
  x => { // アウトプット: 斜線の見出し帯つきカードを 2 列で。中は Zenn の OGP 画像(1200×630)
    for (let i = 0; i < 6; i++) {
      const cx = 100 + (i % 2) * 755, cy = 290 + (i >> 1) * 510, w = 725, h = 480;
      x.lineWidth = 5; x.strokeRect(cx, cy, w, h); x.strokeRect(cx, cy, w, 70);
      x.save(); x.beginPath(); x.rect(cx, cy, w, 70); x.clip();
      for (let k = -70; k < w; k += 24) stroke(x, [[cx + k, cy + 70], [cx + k + 70, cy]], 4);
      x.restore();
      image(x, cx + 30, cy + 100, w - 60, (w - 60) * 630 / 1200, 48, 'OGP');
    }
    return 290 + 2 * 510 + 480;
  },
  x => { // 連絡先: 噛み合う 3 つのブロック
    const blocks: [Pt[], number, number][] = [
      [[[500, 320], [1180, 320], [1180, 640], [1010, 810], [670, 810], [500, 640]], 840, 520],
      [[[120, 880], [560, 880], [780, 1100], [780, 1440], [120, 1440]], 430, 1180],
      [[[1560, 880], [1120, 880], [900, 1100], [900, 1440], [1560, 1440]], 1250, 1180],
    ];
    blocks.forEach(([pts, tx, ty], i) => { box(x, poly(pts)); text(x, 'LINK 0' + (i + 1), tx, ty, 72, 'center'); });
    return 1440;
  },
  x => { // スキル: スケッチがないので仮のゲージ
    [10, 8, 7, 5, 4, 9, 6, 3].forEach((n, i) => {
      const y = 380 + i * 220;
      text(x, 'SKILL 0' + (i + 1), 130, y, 60);
      x.lineWidth = 4;
      for (let j = 0; j < 12; j++) {
        if (j < n) x.fillRect(130 + j * 104, y + 50, 90, 60); else x.strokeRect(130 + j * 104, y + 50, 90, 60);
      }
    });
    return 380 + 7 * 220 + 110;
  },
];
// 作品の詳細: 画像、タグ、本文(タイトルは見出しに出す)
const detailContent: Content = x => {
  image(x, 140, 300, 1400, 788, 64); // 画像(16:9)
  for (let j = 0; j < 3; j++) { x.lineWidth = 4; x.strokeRect(180 + j * 250, 1130, 220, 80); text(x, 'TAG', 290 + j * 250, 1173, 44, 'center'); }
  [1320, 1260, 1340, 1180, 1300, 1240, 1330, 900].forEach((w, i) => bar(x, 180, 1290 + i * 110, w));
  return 1290 + 7 * 110 + 14;
};

// ponytail: スクロールのたびに canvas 全体を描き直している。中身が重くなったら、中身だけ別テクスチャにして UV をずらす
function drawPanel(p: Panel, big: string, small: string, content: Content, isOpen: IsOpen): void {
  const x = p.ctx;
  frame(x, SUB_W, PANEL_H, () => {
    x.save(); x.beginPath(); x.rect(0, VIEW_TOP, SUB_W, VIEW_BOTTOM - VIEW_TOP); x.clip(); // 中身は見出しの下だけに出す
    x.translate(0, -p.scroll); x.letterSpacing = '2px';
    p.max = Math.max(0, content(x, p, isOpen) + 60 - VIEW_BOTTOM);
    x.restore();
    x.lineWidth = 5; x.beginPath(); x.roundRect(80, 80, 1000, 150, 75); x.stroke();
    x.letterSpacing = '4px'; // 見出しは大きい文字の右に小さい文字
    text(x, big, 130, 158, 96); text(x, small, 160 + x.measureText(big).width, 174, 48);
    box(x, BACK, p.hover === p.btns[0]); text(x, '戻る', 1310, 136, 56, 'center');
    x.letterSpacing = '8px'; text(x, 'BACK', 1314, 187, 26, 'center');
    if (p.max) { // スクロールバー
      const top = VIEW_TOP + 20, view = VIEW_BOTTOM - 20 - top, th = view * view / (view + p.max);
      x.fillStyle = ink(); x.globalAlpha = .3; x.fillRect(1631, top, 4, view);
      x.globalAlpha = 1; x.fillRect(1627, top + (view - th) * p.scroll / p.max, 12, th);
    }
  });
  p.tex.needsUpdate = true;
}

// i 番のモニターを描く。作品の詳細は層が深いので赤で描く
export function drawSub(p: Panel, i: number, isOpen: IsOpen): void {
  if (i < DETAIL) drawPanel(p, SECTIONS[i][1], SECTIONS[i][0], CONTENT[i], isOpen);
  else withAccent(RED, () => drawPanel(p, 'WORK 0' + (i - DETAIL + 1), '', detailContent, isOpen));
}
