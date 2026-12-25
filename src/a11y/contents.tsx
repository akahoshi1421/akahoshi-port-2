import type { ReactNode } from "react";
import { DETAIL, WORKS, WORK_COUNT } from "../core/layout";
import { type Bridge, Monitor, OpenButton } from "./parts";

// 各モニターの中身
// ponytail: 中身はまだ仮置きで、canvas 側(sections.ts、works.ts)に描いている文字を手で写している。
// 実際の文章と画像を入れるときに、canvas と DOM が同じデータを読む形にする
type Props = { open: readonly number[]; bridge: Bridge };

const labels = (count: number, label: (k: number) => string): ReactNode => (
  <ul>
    {Array.from({ length: count }, (_, k) => (
      <li key={k}>{label(k)}</li>
    ))}
  </ul>
);
const numbered = (name: string) => (k: number) => `${name} 0${k + 1}`;

const Profile = (): ReactNode => <p>HIROKI AKAHOSHI</p>;
const Career = (): ReactNode => labels(7, () => "20XX");
const Output = (): ReactNode => null; // いまは画像の枠だけ
const Contact = (): ReactNode => labels(3, numbered("LINK"));
const Skill = (): ReactNode => labels(8, numbered("SKILL"));

// 制作物: 作品ごとに、詳細モニターを開くボタン。開いている詳細は、その下に続ける
function Works({ open, bridge }: Props): ReactNode {
  const works = Array.from({ length: WORK_COUNT }, (_, k) => ({
    id: DETAIL + k,
    title: numbered("WORK")(k),
  }));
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
        .map(({ id, title }) => (
          <Monitor key={id} id={id} title={title} heading="h3" bridge={bridge} />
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
