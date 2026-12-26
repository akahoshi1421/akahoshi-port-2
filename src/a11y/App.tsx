import { type ReactNode, useEffect, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { SECTIONS } from "../core/layout";
import { CONTENTS } from "./contents";
import { type Bridge, Monitor, OpenButton } from "./parts";

// キーごとのスクロール量(canvas 上の px)
const SCROLL: Record<string, number | undefined> = {
  ArrowDown: 140,
  ArrowUp: -140,
  PageDown: 1000,
  PageUp: -1000,
};
/**
 * フォーカスのあるモニターの中身を、キーでスクロールする。
 *
 * @remarks
 * canvas の中身は、Tab の移動だけでは下まで見られない。
 *
 * @param e - キーを押したイベント。矢印の上下と PageUp・PageDown に応じる
 * @param bridge - Three.js 側の窓口
 */
function scrollByKey(e: KeyboardEvent, bridge: Bridge): void {
  const id = document.activeElement?.closest("section")?.id; // monitor-3 など
  const d = SCROLL[e.key];
  if (!id || !d) return;
  e.preventDefault();
  bridge.scroll(Number(id.slice("monitor-".length)), d);
}

/**
 * 読み上げとキーボード操作のための DOM。メニューと、開いているモニターの中身を出す。
 *
 * @remarks
 * 画面は canvas 1 枚なので、同じ内容を DOM として裏に持つ。
 * 見た目は canvas が受け持つので、この DOM は画面には見せない(読み上げからは見える隠し方にしてある)。
 *
 * @param props - bridge は Three.js 側の窓口
 * @returns メニューと、開いているモニター
 */
function App({ bridge }: { bridge: Bridge }): ReactNode {
  const open = useSyncExternalStore(bridge.subscribe, bridge.getOpen);
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => scrollByKey(e, bridge);
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [bridge]);
  return (
    <main>
      <h1>HIROKI AKAHOSHI</h1>
      <nav aria-label="メニュー">
        <ul>
          {SECTIONS.map(([name, jp], i) => (
            <li key={name}>
              <OpenButton id={i} panel={-1} open={open.includes(i)} bridge={bridge}>
                {jp}
              </OpenButton>
            </li>
          ))}
        </ul>
      </nav>
      {SECTIONS.map(([name, jp], i) => {
        const Content = CONTENTS[i];
        return (
          open.includes(i) && (
            <Monitor key={name} id={i} title={jp} heading="h2" bridge={bridge}>
              <Content id={i} open={open} bridge={bridge} />
            </Monitor>
          )
        );
      })}
    </main>
  );
}

/**
 * 読み上げとキーボード操作のための DOM を、要素の中に出す。
 *
 * @param root - DOM を出す先の要素
 * @param bridge - Three.js 側の窓口
 */
export function mountA11y(root: HTMLElement, bridge: Bridge): void {
  createRoot(root).render(<App bridge={bridge} />);
}
