import content from "./content.json";
import { DETAIL, workHexes, worksBottom } from "./core/layout";
import { type Chip, type ChipStyle, chips } from "./core/text";
import { type Ctx, box, hits, prose, ring, text, tint } from "./draw";
import { image } from "./image";
import type { Panel } from "./panel";
import { FONT } from "./theme";

// 段に並べるものの見た目。文字の大きさ、枠の高さ、段の送り、あとは core/text の ChipStyle。タグは線の太さも
type FlowStyle = ChipStyle & { size: number; h: number; pitch: number };
type TagStyle = FlowStyle & { line: number };
// 六角形の中は 3 段まで。六角形は下ほど狭いので、段ごとに上限を狭くする
// (各段の下端での内側の幅は、上から約 664・578・493)
const HEX_TAG: TagStyle = {
  size: 30,
  h: 56,
  line: 3,
  pitch: 74,
  min: 164,
  pad: 14,
  gap: 15,
  limits: [620, 550, 470],
};
const DETAIL_TAG: TagStyle = {
  size: 44,
  h: 80,
  line: 4,
  pitch: 100,
  min: 220,
  pad: 20,
  gap: 30,
  limits: [1320],
};

// 詳細に置くリンクのボタン。タグと見分けがつくよう、二重の枠で大きめにする
const LINK_STYLE: FlowStyle = {
  size: 44,
  h: 96,
  pitch: 126,
  min: 300,
  pad: 44,
  gap: 30,
  limits: [1140],
};
const LINK_LEFT = 360; // リンクのボタンの左端。先頭に書く「リンク:」のぶん、タグより右へ寄せる

/**
 * タグやリンクを段に並べて、文字を書く。枠は each で描く。
 *
 * @param x - 描く先
 * @param names - 並べるものの文字
 * @param s - 並べるものの見た目
 * @param at - [1 段目の上端の y, 出す段の数の上限]。上限より下の段は出さない
 * @param left - 段の幅を受けて、段の左端の x を返す関数
 * @param each - 1 つぶんの枠を描く関数。c は並べるもの、(tx, ty) は枠の左上
 * @returns 並べた段の数
 */
function flow(
  x: Ctx,
  names: string[],
  s: FlowStyle,
  [top, maxRows]: [top: number, maxRows: number],
  left: (w: number) => number,
  each: (c: Chip, tx: number, ty: number) => void,
): number {
  x.font = `900 ${s.size}px ${FONT}`; // 幅を測るため、先にフォントを決める
  const rows = chips(names, s, (t) => x.measureText(t).width).slice(0, maxRows);
  rows.forEach((row, r) => {
    let tx = left(row.reduce((sum, c) => sum + c.w + s.gap, -s.gap));
    for (const c of row) {
      each(c, tx, top + r * s.pitch);
      text(x, c.label, tx + c.w / 2, top + r * s.pitch + s.h / 2 + 2, s.size, "center");
      tx += c.w + s.gap;
    }
  });
  return rows.length;
}

/**
 * タグを段に並べて描く。
 *
 * @param x - 描く先
 * @param names - タグの文字
 * @param s - タグの見た目
 * @param at - [1 段目の上端の y, 出す段の数の上限]。上限より下の段は出さない
 * @param left - 段の幅を受けて、段の左端の x を返す関数
 * @returns 描いた段の数
 */
const tags = (
  x: Ctx,
  names: string[],
  s: TagStyle,
  at: [top: number, maxRows: number],
  left: (w: number) => number,
): number =>
  flow(x, names, s, at, left, (c, tx, ty) => {
    x.lineWidth = s.line;
    x.strokeRect(tx, ty, c.w, s.h);
  });

/**
 * 「リンク:」に続けて、リンクのボタンを段に並べて描く。
 *
 * @remarks
 * 描いた位置を、押せる範囲としてモニターのボタンに書き込む(btns の先頭は戻るボタン)。
 *
 * @param x - 描く先
 * @param p - 描いているモニター
 * @param names - リンクの文字
 * @param top - 1 段目の上端の y
 * @returns 描いたボタンの下端の y
 */
function links(x: Ctx, p: Panel, names: string[], top: number): number {
  text(x, "リンク:", 180, top + LINK_STYLE.h / 2 + 2, LINK_STYLE.size);
  let k = 0;
  const rows = flow(
    x,
    names,
    LINK_STYLE,
    [top, Infinity],
    () => LINK_LEFT,
    (c, tx, ty) => {
      const b = p.btns[++k];
      b.pts = [
        [tx, ty],
        [tx + c.w, ty],
        [tx + c.w, ty + LINK_STYLE.h],
        [tx, ty + LINK_STYLE.h],
      ];
      box(x, b.pts, p.hover === b);
      if (p.focus === b) ring(x, b.pts);
    },
  );
  return top + (rows - 1) * LINK_STYLE.pitch + LINK_STYLE.h;
}

/**
 * 制作物の中身を描く。六角形を 2 列で噛み合わせ、中に題名・画像・タグを置く。押すと詳細モニターが開く。
 *
 * @param x - 描く先
 * @param p - 描いているモニター
 * @param isOpen - 番号のモニターが開いているかを返す関数
 * @returns 描いた中身の下端の y
 */
export function works(x: Ctx, p: Panel, isOpen: (i: number) => boolean): number {
  workHexes(content.works.length).forEach(({ cx, cy, pts }, i) => {
    const work = content.works[i];
    box(x, pts);
    if (hits(p.hover, DETAIL + i) || isOpen(DETAIL + i)) tint(x, pts); // ホバー中・開いている作品
    text(x, work.title, cx, cy - 285, 54, "center", 500);
    image(x, [cx - 260, cy - 235, 520, 292], work.image); // 画像(16:9)
    tags(x, work.tags, HEX_TAG, [cy + 95, 3], (w) => cx - w / 2); // 段ごとに中央へ寄せる
    if (hits(p.focus, DETAIL + i)) ring(x, pts);
  });
  return worksBottom(content.works.length);
}

/**
 * 作品の詳細の中身を描く。画像、タグ、リンク(あれば)、本文。題名は見出しに出す。
 *
 * @remarks
 * タグとリンクの段が増えたぶん、本文は下がる。
 *
 * @param x - 描く先
 * @param p - 描いているモニター
 * @param n - 作品の番号(0 から)
 * @returns 描いた中身の下端の y
 */
export function detail(x: Ctx, p: Panel, n: number): number {
  const work = content.works[n];
  image(x, [140, 300, 1400, 788], work.image); // 画像(16:9)
  const rows = tags(x, work.tags, DETAIL_TAG, [1130, Infinity], () => 180);
  let y = 1110 + rows * DETAIL_TAG.pitch; // タグの下端
  const names = work.links.map((l) => l.name);
  if (names.length) y = links(x, p, names, y + 40);
  return prose(x, work.text, [180, y + 110, 1320], 52);
}
