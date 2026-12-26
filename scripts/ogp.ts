// アウトプットの各記事から OGP 画像(og:image)を取り、src/ogp/ に「記事の id.拡張子」の名前で保存する。
// カードの描画は、id と同じ名前の画像を出す。dev と build の前に走り、画像がすでにある id は飛ばすので、
// 通信するのは記事を足したときだけ。取り直したいときは、その画像を消す。自分で用意した画像を置いてもいい
// ponytail: OGP 画像のない記事は、走るたびに取りに行く。件数が増えて遅くなったら、取れなかった id を覚える
import { mkdir, readdir, writeFile } from "node:fs/promises";
import content from "../src/content.json";

const DIR = "src/ogp";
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

// 画像を id の名前で保存する。画像でないか、大きすぎれば何もしない
async function save(id: string, src: string): Promise<void> {
  const res = await get(src);
  const ext = extOf(res);
  const body = new Uint8Array(await res.arrayBuffer());
  if (res.ok && ext && body.length <= MAX) await writeFile(`${DIR}/${id}.${ext}`, body);
}

// 記事 1 件の画像を取る。失敗しても止めない(カードは枠だけになり、次の回でやり直す)
async function fetchOne(id: string, page: string): Promise<void> {
  try {
    const src = await ogImage(page);
    if (src) await save(id, src);
  } catch (e) {
    console.warn(`OGP 画像を取れませんでした: ${page}`, e);
  }
}

await mkdir(DIR, { recursive: true });
const have = new Set((await readdir(DIR)).map((file) => file.split(".")[0]));
for (const { id, url } of content.output) {
  // id はファイル名になるので、使える文字を絞る
  if (!/^[a-z0-9-]+$/.test(id)) console.warn(`id に使えるのは英小文字・数字・ハイフンです: ${id}`);
  else if (!have.has(id)) await fetchOne(id, url);
}
