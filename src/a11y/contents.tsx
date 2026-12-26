import type { ReactNode } from "react";
import content from "../content.json";
import { DETAIL, LINK, SKILL_STEPS, WORKS } from "../core/layout";
import { type Bridge, Monitor, OpenButton, focusProps } from "./parts";

// 各モニターの中身。canvas 側(sections.ts、works.ts)と同じ content.json を読む
// ponytail: 画像は canvas にだけ出している。画像の説明文を JSON に持たせたら、ここにも img を出す
type Props = { id: number; open: readonly number[]; bridge: Bridge };

/**
 * 文章を、段落ごとの p 要素にする。
 *
 * @param text - 段落ごとの文章
 * @returns p 要素の並び
 */
const paragraphs = (text: string[]): ReactNode => text.map((t, k) => <p key={k}>{t}</p>);

type LinksProps = { id: number; bridge: Bridge; items: { label: string; url: string }[] };
/**
 * リンクの一覧。別のタブで開く。
 *
 * @remarks
 * フォーカスが来たら、canvas 側の同じ並び順のボタンに印が付く。
 *
 * @param props - id はリンクのあるモニターの番号、bridge は Three.js 側の窓口、items はリンクの文字と URL
 * @returns リンクのリスト
 */
const Links = ({ id, bridge, items }: LinksProps): ReactNode => (
  <ul>
    {items.map(({ label, url }, k) => (
      <li key={url}>
        <a href={url} target="_blank" rel="noreferrer" {...focusProps(bridge, id, LINK + k)}>
          {label}
        </a>
      </li>
    ))}
  </ul>
);

/**
 * 自己紹介の中身。名前と本文。
 *
 * @returns 中身の要素
 */
const Profile = (): ReactNode => (
  <>
    <p>{content.profile.name}</p>
    {paragraphs(content.profile.text)}
  </>
);
/**
 * キャリアの中身。1 件ごとに、年・見出し・説明。
 *
 * @returns 中身の要素
 */
const Career = (): ReactNode => (
  <ul>
    {content.career.map(({ year, title, text }) => (
      <li key={year + title}>
        <h3>
          {year} {title}
        </h3>
        {text && <p>{text}</p>}
      </li>
    ))}
  </ul>
);
/**
 * アウトプットの中身。記事へのリンクの一覧。
 *
 * @param props - id はこのモニターの番号、bridge は Three.js 側の窓口
 * @returns 中身の要素
 */
const Output = ({ id, bridge }: Props): ReactNode => (
  <Links
    id={id}
    bridge={bridge}
    items={content.output.map(({ title, url }) => ({ label: title, url }))}
  />
);
/**
 * 連絡先の中身。連絡先へのリンクの一覧。
 *
 * @param props - id はこのモニターの番号、bridge は Three.js 側の窓口
 * @returns 中身の要素
 */
const Contact = ({ id, bridge }: Props): ReactNode => (
  <Links
    id={id}
    bridge={bridge}
    items={content.contact.map(({ name, url }) => ({ label: name, url }))}
  />
);
/**
 * スキルの中身。level の基準と、スキルごとの level。
 *
 * @returns 中身の要素
 */
const Skill = (): ReactNode => (
  <>
    {paragraphs(content.skillCriteria)}
    <ul>
      {content.skill.map(({ name, level }) => (
        <li key={name}>
          {name}: {level} / {SKILL_STEPS}
        </li>
      ))}
    </ul>
  </>
);

/**
 * 制作物の中身。作品ごとに、詳細モニターを開くボタンを出す。開いている詳細は、その下に続ける。
 *
 * @param props - open は開いているサブモニターの番号、bridge は Three.js 側の窓口
 * @returns 中身の要素
 */
function Works({ open, bridge }: Props): ReactNode {
  const works = content.works.map((work, k) => ({ ...work, id: DETAIL + k }));
  return (
    <>
      <ul>
        {works.map(({ id, title }) => (
          <li key={id}>
            <OpenButton id={id} panel={WORKS} open={open.includes(id)} bridge={bridge}>
              {title}
            </OpenButton>
          </li>
        ))}
      </ul>
      {works
        .filter(({ id }) => open.includes(id))
        .map(({ id, title, tags, links, text }) => (
          <Monitor key={id} id={id} title={title} heading="h3" bridge={bridge}>
            <ul>
              {tags.map((tag) => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
            {links.length > 0 && (
              <>
                <p>リンク:</p>
                <Links
                  id={id}
                  bridge={bridge}
                  items={links.map((l) => ({ label: l.name, url: l.url }))}
                />
              </>
            )}
            {paragraphs(text)}
          </Monitor>
        ))}
    </>
  );
}

// SECTIONS と同じ並び
export const CONTENTS: ((props: Props) => ReactNode)[] = [
  Profile,
  Works,
  Career,
  Output,
  Contact,
  Skill,
];
