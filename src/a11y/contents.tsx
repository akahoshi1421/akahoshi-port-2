import type { ReactNode } from "react";
import content from "../content.json";
import { DETAIL, LINK, SKILL_STEPS, WORKS } from "../core/layout";
import { type Bridge, Monitor, OpenButton, focusProps } from "./parts";

// 各モニターの中身。canvas 側(sections.ts、works.ts)と同じ content.json を読む
// ponytail: 画像は canvas にだけ出している。画像の説明文を JSON に持たせたら、ここにも img を出す
type Props = { id: number; open: readonly number[]; bridge: Bridge };

const paragraphs = (text: string[]): ReactNode => text.map((t, k) => <p key={k}>{t}</p>);

// リンクの一覧。別のタブで開く。フォーカスが来たら、canvas 側の同じ並び順のボタンに印が付く
type LinksProps = { id: number; bridge: Bridge; items: { label: string; url: string }[] };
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

const Profile = (): ReactNode => (
  <>
    <p>{content.profile.name}</p>
    {paragraphs(content.profile.text)}
  </>
);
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
const Output = ({ id, bridge }: Props): ReactNode => (
  <Links
    id={id}
    bridge={bridge}
    items={content.output.map(({ title, url }) => ({ label: title, url }))}
  />
);
const Contact = ({ id, bridge }: Props): ReactNode => (
  <Links
    id={id}
    bridge={bridge}
    items={content.contact.map(({ name, url }) => ({ label: name, url }))}
  />
);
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

// 制作物: 作品ごとに、詳細モニターを開くボタン。開いている詳細は、その下に続ける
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
