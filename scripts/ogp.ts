// アウトプットの各記事から OGP 画像(og:image)を取り、public/ogp/ に保存する。
// 記事の URL と保存したファイル名の対応を src/ogp.json に書き、カードの描画がそれを読む。
// dev と build の前に走る。取得済みの URL は飛ばすので、通信するのは記事を足したときだけ。
// OGP 画像のない記事は "" で覚える。取り直したいときは、src/ogp.json からその行を消す
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import content from "../src/content.json";
import known from "../src/ogp.json";

const DIR = "public/ogp";
const MAX = 5_000_000; // これより大きい画像は保存しない
const EXT: Record<string, string | undefined> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};
const get = (url: string): Promise<Response> =>
  fetch(url, {
    headers: { "user-agent": "Mozilla/5.0 (compatible; ogp-fetcher)" },
    signal: AbortSignal.timeout(15_000),
  });

// 記事のページから og:image の URL を読む。なければ undefined
async function ogImage(page: string): Promise<string | undefined> {
  let src: string | null = null;
  const meta = {
    element: (el: HTMLRewriterTypes.Element) => void (src ??= el.getAttribute("content")),
  };
  await new HTMLRewriter()
    .on('meta[property="og:image"]', meta)
    .transform(await get(page))
    .text();
  // ponytail: HTMLRewriter は属性の文字参照を戻さない。URL に出てくる &amp; だけ戻している
  return src ? new URL(String(src).replaceAll("&amp;", "&"), page).href : undefined;
}

// 応答の画像の拡張子。画像でなければ undefined
const extOf = (res: Response): string | undefined =>
  EXT[res.headers.get("content-type")?.split(";")[0] ?? ""];

// 画像を保存して、ファイル名を返す。画像でないか、大きすぎれば ""
async function save(page: string, src: string): Promise<string> {
  const res = await get(src);
  const ext = extOf(res);
  const body = new Uint8Array(await res.arrayBuffer());
  if (!res.ok || !ext || body.length > MAX) return "";
  const name = `${createHash("sha1").update(page).digest("hex").slice(0, 12)}.${ext}`;
  await writeFile(`${DIR}/${name}`, body);
  return name;
}

// 記事 1 件の画像を取る。通信に失敗したら undefined(覚えずに、次の回でやり直す)
async function fetchOne(page: string): Promise<string | undefined> {
  try {
    const src = await ogImage(page);
    return src ? await save(page, src) : "";
  } catch (e) {
    console.warn(`OGP 画像を取れませんでした: ${page}`, e);
    return undefined;
  }
}

const cache: Record<string, string | undefined> = known;
const map: Record<string, string> = {};
await mkdir(DIR, { recursive: true });
for (const { url } of content.output) {
  const name = cache[url] ?? (await fetchOne(url));
  if (name !== undefined) map[url] = name;
}
await writeFile("src/ogp.json", `${JSON.stringify(map, null, 2)}\n`);
