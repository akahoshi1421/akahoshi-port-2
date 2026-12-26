import { LAT_LIMIT, MAIN_HH, R, rad } from "./config";

// モニターの中心と、幅の半分(どれも弧長)
export type Spot = { u: number; v: number; hw: number };

const GAP = 0.03; // モニター同士に空ける隙間(ラジアン)
const HALF_LAT = MAIN_HH / R; // モニターの緯度の半幅
const LAT_MAX = rad(LAT_LIMIT) - HALF_LAT; // 端が緯度 LAT_LIMIT を越えない、中心の緯度の上限
const halfLon = (lat: number) => MAIN_HH / (R * Math.cos(lat)); // その緯度に置いたサブの経度の半幅
// 緯度 lat に置いたサブとモニター q が、隙間を空けて横に並ぶときの、中心の経度の差
const reach = (lat: number, q: Spot) => halfLon(lat) + q.hw / (R * Math.cos(q.v / R)) + GAP;

// (lon, lat) に置いたサブと、開いているモニター q が重なる大きさ。重ならなければ 0
const overlap = (lon: number, lat: number, q: Spot) =>
  Math.max(0, reach(lat, q) - Math.abs(lon - q.u / R)) *
  Math.max(0, 2 * HALF_LAT + GAP - Math.abs(lat - q.v / R));

// 親 parent の左右どちらかで、高さが親に近く、端が緯度 LAT_LIMIT を越えない場所をひとつ選ぶ
function candidate(parent: Spot, random: () => number): [lon: number, lat: number] {
  const lat = Math.max(-LAT_MAX, Math.min(LAT_MAX, parent.v / R + (random() * 2 - 1) * LAT_MAX));
  const side = random() < 0.5 ? -1 : 1;
  return [parent.u / R + side * (reach(lat, parent) + random() * 0.35), lat];
}

// サブモニターを出す場所 [u, v]。開いた元のモニター(親 parent)のすぐ横の候補のうち、
// 開いているモニター(others)との重なりがいちばん小さいものを選ぶ。
// 候補は親の横なので、others に親が入っていても重なりは 0 になる
export function findSpot(
  parent: Spot,
  others: Spot[],
  random: () => number = Math.random,
): [u: number, v: number] {
  let best: [number, number] = [0, 0],
    bestScore = Infinity;
  for (let k = 0; k < 200 && bestScore > 0; k++) {
    const [lon, lat] = candidate(parent, random);
    const score = others.reduce((sum, q) => sum + overlap(lon, lat, q), 0);
    if (score < bestScore) {
      bestScore = score;
      best = [lon * R, lat * R];
    }
  }
  return best;
}
