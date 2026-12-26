// 画面の割り付け: モニターの番号、canvas の大きさ、押せる範囲。描画にも当たり判定にも使う
export type Pt = [number, number];
// 押せる範囲。i は開閉する相手のモニターの番号。scrolls つきは中身と一緒にスクロールする。
// href つきはリンクで、押すとその URL を開く(i は LINK + 並び順で、モニターの番号とは重ならない)
export type Button = { i: number; pts: Pt[]; scrolls?: boolean; href?: string };

// モニターの番号: 0〜5 がセクション、DETAIL 以降が制作物の詳細(DETAIL + 作品番号)
export const SECTIONS = [
  ["PROFILE", "自己紹介"],
  ["WORKS", "制作物"],
  ["CAREER", "キャリア"],
  ["OUTPUT", "アウトプット"],
  ["CONTACT", "連絡先"],
  ["SKILL", "スキル"],
];
export const WORKS = 1,
  OUTPUT = 3,
  CONTACT = 4;
export const DETAIL = SECTIONS.length;
/**
 * モニターを開く元のモニター(親)の番号を返す。
 *
 * @remarks
 * 作品の詳細は制作物から、セクションはメインから開く。
 * モニターは親の近くに出し、閉じると親へ視点を戻す。階層を足すときは、ここに親を書く。
 *
 * @param i - モニターの番号
 * @returns 親のモニターの番号。親がメインなら -1
 */
export const parentOf = (i: number): number => (i >= DETAIL ? WORKS : -1);
export const LINK = 1000;

export const MAIN_W = 1440,
  SUB_W = 1680,
  PANEL_H = 1680; // canvas の大きさ
export const VIEW_TOP = 250, // サブの中身が見える範囲(見出しの下から枠の下端まで)
  VIEW_BOTTOM = 1656;

// ---------- メイン: 左右の矢羽根ボタンを半段ずらして噛み合わせたメニュー ----------
const H = 230,
  PITCH = H + 36,
  Y0 = 650,
  CX = 720,
  K = 48,
  K2 = 82;
export const MAIN_BUTTONS = SECTIONS.map(([name, jp], i) => {
  const right = i % 2,
    s = right ? -1 : 1, // 矢羽根の向き
    edge = right ? 1356 : 84,
    t = Y0 + (i >> 1) * PITCH + (right * PITCH) / 2,
    b = t + H,
    c = t + H / 2;
  const pts: Pt[] = [
    [edge, t],
    [CX - s * K2, t],
    [CX + s * K, c],
    [CX - s * K2, b],
    [edge, b],
  ];
  return { i, name, jp, tx: right ? 1055 : 385, ty: c, pts };
});

// ---------- サブ: 戻るボタンと、制作物の六角形 ----------
export const BACK: Pt[] = [
  [1195, 90],
  [1425, 90],
  [1425, 220],
  [1195, 220],
  [1130, 155],
];

// 制作物の六角形。2 列ぶんの幅 3.5r + 隙間が、左端 60 からスクロールバー手前 1610 までに収まる最大の半径にする
export const HEX_GAP = 26,
  HEX_R = (1550 - HEX_GAP * 0.866) / 3.5,
  HEX_HH = (HEX_R * Math.sqrt(3)) / 2,
  HEX_PITCH = 2 * HEX_HH + HEX_GAP;
/**
 * 制作物の六角形を、2 列で噛み合うように並べる。
 *
 * @param n - 作品の数
 * @returns 作品ごとの、六角形の中心 (cx, cy) と頂点 pts
 */
export const workHexes = (n: number) =>
  Array.from({ length: n }, (_, i) => {
    const col = i % 2,
      cx = 60 + HEX_R + col * (1.5 * HEX_R + HEX_GAP * 0.866),
      cy = 300 + HEX_HH + (i >> 1) * HEX_PITCH + (col * HEX_PITCH) / 2;
    const pts = [0, 1, 2, 3, 4, 5].map((j): Pt => [
      cx + HEX_R * Math.cos((j * Math.PI) / 3),
      cy + HEX_R * Math.sin((j * Math.PI) / 3),
    ]);
    return { cx, cy, pts };
  });
/**
 * 制作物の六角形の並びの下端を求める。
 *
 * @remarks
 * i 番目の六角形は、半段 × i だけ下がる。
 *
 * @param n - 作品の数
 * @returns 並びの下端の y
 */
export const worksBottom = (n: number): number => 300 + 2 * HEX_HH + ((n - 1) / 2) * HEX_PITCH;

// アウトプットのカード。2 列に並べる
export const CARD_W = 725,
  CARD_H = 480;
/**
 * アウトプットのカードの位置を求める。
 *
 * @param k - カードの並び順(0 から)
 * @returns カードの左上の位置
 */
export const cardAt = (k: number): Pt => [100 + (k % 2) * 755, 290 + (k >> 1) * 510];
/**
 * アウトプットのカードの並びの下端を求める。
 *
 * @param n - カードの枚数
 * @returns 並びの下端の y
 */
export const cardsBottom = (n: number): number => 260 + Math.ceil(n / 2) * 510;
/**
 * アウトプットのカードの形を求める。
 *
 * @param k - カードの並び順(0 から)
 * @returns カードの四隅
 */
const cardPts = (k: number): Pt[] => {
  const [x, y] = cardAt(k);
  return [
    [x, y],
    [x + CARD_W, y],
    [x + CARD_W, y + CARD_H],
    [x, y + CARD_H],
  ];
};

// 連絡先: 噛み合う 3 つのブロック。pts は形、(tx, ty) は文字の位置
// ponytail: 形を 3 つぶんしか決めていないので、4 件目からは出ない。増やすなら並べ方を決める
// prettier-ignore
export const CONTACT_BLOCKS: { pts: Pt[]; tx: number; ty: number }[] = [
  { pts: [[500, 320], [1180, 320], [1180, 640], [1010, 810], [670, 810], [500, 640]], tx: 840, ty: 520 },
  { pts: [[120, 880], [560, 880], [780, 1100], [780, 1440], [120, 1440]], tx: 430, ty: 1180 },
  { pts: [[1560, 880], [1120, 880], [900, 1100], [900, 1440], [1560, 1440]], tx: 1250, ty: 1180 },
];

// モニターの中に並ぶものの数とリンク先(中身のデータから渡す)。links は作品ごとの、詳細に置くリンク
export type Items = { works: number; output: string[]; contact: string[]; links: string[][] };
/**
 * リンクのボタンを作る。
 *
 * @param href - 押すと開く URL
 * @param k - モニターの中での、リンクの並び順(0 から)
 * @param pts - 押せる範囲
 * @returns 中身と一緒にスクロールする、リンクのボタン
 */
const link = (href: string, k: number, pts: Pt[]): Button => ({
  i: LINK + k,
  pts,
  scrolls: true,
  href,
});
// 戻るボタンのほかに置くボタン。制作物は詳細を開く六角形、アウトプットと連絡先はリンク
const EXTRA: Record<number, ((items: Items) => Button[]) | undefined> = {
  [WORKS]: ({ works }) =>
    workHexes(works).map((w, k) => ({ i: DETAIL + k, pts: w.pts, scrolls: true })),
  [OUTPUT]: ({ output }) => output.map((href, k) => link(href, k, cardPts(k))),
  [CONTACT]: ({ contact }) =>
    contact.slice(0, CONTACT_BLOCKS.length).map((href, k) => link(href, k, CONTACT_BLOCKS[k].pts)),
};

/**
 * 作品の詳細に置くリンクのボタンを作る。
 *
 * @remarks
 * 位置はタグの段数と文字の幅で変わるので、描くときに決めて pts に書き込む。
 * それまでは空で、どこも押せない。
 *
 * @param i - モニターの番号
 * @param items - モニターの中に並ぶものの数とリンク先
 * @returns リンクのボタン。詳細でないモニターには 1 つもない
 */
const detailLinks = (i: number, { links }: Items): Button[] =>
  (links[i - DETAIL] ?? []).map((href, k) => link(href, k, []));

/**
 * サブモニターのボタンを作る。
 *
 * @param i - モニターの番号
 * @param items - モニターの中に並ぶものの数とリンク先
 * @returns モニターのボタン。先頭は必ず戻るボタン
 */
export function subButtons(i: number, items: Items): Button[] {
  return [{ i, pts: BACK }, ...(EXTRA[i]?.(items) ?? detailLinks(i, items))];
}

export const SKILL_STEPS = 12; // スキルのゲージのマス数
