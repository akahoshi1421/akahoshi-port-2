import { LAT_LIMIT, MAIN_HH, R, rad } from "./config";

type Spot = { u: number; v: number }; // モニターの中心(弧長)

const GAP = 0.03; // モニター同士に空ける隙間(ラジアン)
const HALF_LAT = MAIN_HH / R; // モニターの緯度の半幅
const halfLon = (lat: number) => MAIN_HH / (R * Math.cos(lat)); // その緯度に置いたサブの経度の半幅

// (lon, lat) に置いたサブと、開いているサブ q が重なる大きさ。重ならなければ 0
const overlap = (lon: number, lat: number, q: Spot) =>
  Math.max(0, halfLon(lat) + halfLon(q.v / R) + GAP - Math.abs(lon - q.u / R)) *
  Math.max(0, 2 * HALF_LAT + GAP - Math.abs(lat - q.v / R));

// メインの左右どちらかで、端が緯度 LAT_LIMIT を越えない場所をひとつ選ぶ
function candidate(mainHw: number, random: () => number): [lon: number, lat: number] {
  const lat = (random() * 2 - 1) * (rad(LAT_LIMIT) - HALF_LAT);
  const side = random() < 0.5 ? -1 : 1;
  return [side * (mainHw / R + halfLon(lat) + GAP + random() * 0.35), lat];
}

// サブモニターを出す場所 [u, v]。候補のうち、開いているサブ(others)との重なりがいちばん小さいものを選ぶ。
// mainHw はメインの幅の半分(弧長)
export function findSpot(
  mainHw: number,
  others: Spot[],
  random: () => number = Math.random,
): [u: number, v: number] {
  let best: [number, number] = [0, 0],
    bestScore = Infinity;
  for (let k = 0; k < 200 && bestScore > 0; k++) {
    const [lon, lat] = candidate(mainHw, random);
    const score = others.reduce((sum, q) => sum + overlap(lon, lat, q), 0);
    if (score < bestScore) {
      bestScore = score;
      best = [lon * R, lat * R];
    }
  }
  return best;
}
