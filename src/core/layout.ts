// 画面の割り付け: モニターの番号、canvas の大きさ、押せる範囲。描画にも当たり判定にも使う
export type Pt = [number, number];
// 押せる範囲。i は開閉する相手のモニターの番号。scrolls つきは中身と一緒にスクロールする
export type Button = { i: number; pts: Pt[]; scrolls?: boolean };

// モニターの番号: 0〜5 がセクション、DETAIL 以降が制作物の詳細(DETAIL + 作品番号)
export const SECTIONS = [
  ["PROFILE", "自己紹介"],
  ["WORKS", "制作物"],
  ["CAREER", "キャリア"],
  ["OUTPUT", "アウトプット"],
  ["CONTACT", "連絡先"],
  ["SKILL", "スキル"],
];
export const WORKS = 1;
export const DETAIL = SECTIONS.length;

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
  [1180, 90],
  [1410, 90],
  [1475, 155],
  [1410, 220],
  [1180, 220],
];

// 制作物の六角形。2 列ぶんの幅 3.5r + 隙間が、左端 60 からスクロールバー手前 1610 までに収まる最大の半径にする
export const HEX_GAP = 26,
  HEX_R = (1550 - HEX_GAP * 0.866) / 3.5,
  HEX_HH = (HEX_R * Math.sqrt(3)) / 2,
  HEX_PITCH = 2 * HEX_HH + HEX_GAP;
// 作品 n 個ぶんの六角形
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
// 作品 n 個ぶんの六角形の並びの下端(i 番目の六角形は、半段 × i だけ下がる)
export const worksBottom = (n: number): number => 300 + 2 * HEX_HH + ((n - 1) / 2) * HEX_PITCH;

// i 番のモニターのボタン。先頭は必ず戻るボタン。制作物では、作品の数だけ並ぶ六角形が詳細を開くボタンになる
export function subButtons(i: number, workCount: number): Button[] {
  const back: Button = { i, pts: BACK };
  return i === WORKS
    ? [back, ...workHexes(workCount).map((w, k) => ({ i: DETAIL + k, pts: w.pts, scrolls: true }))]
    : [back];
}

export const SKILL_STEPS = 12; // スキルのゲージのマス数
