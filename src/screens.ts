import content from "./content.json";
import * as L from "./core/layout";
import { scrollMax, thumb } from "./core/view";
import { type Ctx, box, frame, ink, ring, text, withAccent } from "./draw";
import type { Panel } from "./panel";
import { career, contact, output, profile, skill } from "./sections";
import { RED } from "./theme";
import { detail, works } from "./works";

type IsOpen = (i: number) => boolean;
// モニターの中身。スクロール量の計算に使うので、描いた中身の下端の y を返す
type Content = (x: Ctx, p: Panel, isOpen: IsOpen) => number;
const CONTENT: Content[] = [profile, works, career, output, contact, skill]; // SECTIONS と同じ並び

// メイン: 名前と、矢羽根ボタンのメニュー
export function drawMain(p: Panel, isOpen: IsOpen): void {
  const x = p.ctx;
  frame(x, L.MAIN_W, L.PANEL_H, () => {
    x.letterSpacing = "8px";
    text(x, "HIROKI", 130, 250, 150);
    text(x, "AKAHOSHI", 330, 430, 150);
    for (const b of L.MAIN_BUTTONS) {
      // 日本語を大きく、その下に英語を小さく
      box(x, b.pts, p.hover === b || isOpen(b.i));
      x.letterSpacing = "4px";
      text(x, b.jp, b.tx, b.ty - 22, 76, "center");
      x.letterSpacing = "8px";
      text(x, b.name, b.tx + 4, b.ty + 58, 32, "center");
      if (p.focus === b) ring(x, b.pts);
    }
  });
  p.tex.needsUpdate = true;
}

// 見出し(大きい文字の右に小さい文字)と戻るボタン
function header(x: Ctx, p: Panel, big: string, small: string): void {
  x.lineWidth = 5;
  x.beginPath();
  x.roundRect(80, 80, 1000, 150, 75);
  x.stroke();
  x.letterSpacing = "4px";
  text(x, big, 130, 158, 96, "left", 900); // 長い題名は枠に収まるように詰める
  text(x, small, 160 + Math.min(x.measureText(big).width, 900), 174, 48);
  box(x, L.BACK, p.hover === p.btns[0]);
  text(x, "戻る", 1310, 136, 56, "center");
  x.letterSpacing = "8px";
  text(x, "BACK", 1314, 187, 26, "center");
  if (p.focus === p.btns[0]) ring(x, L.BACK);
}

function scrollbar(x: Ctx, p: Panel): void {
  const top = L.VIEW_TOP + 20,
    len = L.VIEW_BOTTOM - 20 - top,
    [y, size] = thumb(top, len, p.scroll, p.max);
  x.fillStyle = ink();
  x.globalAlpha = 0.3;
  x.fillRect(1631, top, 4, len);
  x.globalAlpha = 1;
  x.fillRect(1627, y, 12, size);
}

// サブ: 見出し、戻るボタン、スクロールする中身
// ponytail: スクロールのたびに canvas 全体を描き直している。中身が重くなったら、中身だけ別テクスチャにして UV をずらす
function drawPanel(p: Panel, big: string, small: string, content: Content, isOpen: IsOpen): void {
  const x = p.ctx;
  frame(x, L.SUB_W, L.PANEL_H, () => {
    x.save();
    x.beginPath();
    x.rect(0, L.VIEW_TOP, L.SUB_W, L.VIEW_BOTTOM - L.VIEW_TOP);
    x.clip(); // 中身は見出しの下だけに出す
    x.translate(0, -p.scroll);
    x.letterSpacing = "2px";
    p.max = scrollMax(content(x, p, isOpen));
    x.restore();
    header(x, p, big, small);
    if (p.max) scrollbar(x, p);
  });
  p.tex.needsUpdate = true;
}

// i 番のモニターを描く。作品の詳細は層が深いので赤で描く
export function drawSub(p: Panel, i: number, isOpen: IsOpen): void {
  const n = i - L.DETAIL;
  if (n < 0) drawPanel(p, L.SECTIONS[i][1], L.SECTIONS[i][0], CONTENT[i], isOpen);
  else
    withAccent(RED, () =>
      drawPanel(p, content.works[n].title, "", (x, q) => detail(x, q, n), isOpen),
    );
}
