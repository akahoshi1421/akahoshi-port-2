import { type ReactNode, useEffect, useRef } from "react";

// a11y 用の DOM から見た、Three.js 側の窓口
export type Bridge = {
  subscribe: (listener: () => void) => () => void;
  getOpen: () => readonly number[]; // 開いているサブモニターの番号
  toggle: (i: number) => void; // i 番のモニターを開閉する
  // キーボードのフォーカスが移ったことを伝える。panel はフォーカスのあるモニター(メインは -1)、
  // button はそのモニターの中で強調するボタンの番号(なければ null)
  showFocus: (panel: number, button: number | null) => void;
  hideFocus: () => void; // フォーカスの印を消す
  scroll: (panel: number, d: number) => void; // panel 番のモニターの中身を d だけスクロールする
};

// 最後の操作がキーボードかどうか。:focus-visible は、スクリプトで移したフォーカスにも付くので使えない
let byKeyboard = false;
const track = (value: boolean) => () => {
  byKeyboard = value;
};
addEventListener("keydown", track(true), true);
addEventListener("pointerdown", track(false), true);
// ほかのウィンドウから戻ると、フォーカスのある要素に focus がもう一度届く。
// 切り替えに使った修飾キーをキーボード操作と数えないよう、離れるときに戻しておく
addEventListener("blur", track(false));

// キーボードでフォーカスが来たときだけ、canvas 側にも見えるようにする。
// マウスやタッチで開閉したときのフォーカス移動では、canvas の表示を動かさない
export const focusProps = (bridge: Bridge, panel: number, button: number | null) => ({
  onFocus: (): void => {
    if (byKeyboard) bridge.showFocus(panel, button);
    else bridge.hideFocus();
  },
  onBlur: bridge.hideFocus,
});

type OpenButtonProps = {
  id: number; // 開閉する相手のモニターの番号
  panel: number; // このボタンが載っているモニターの番号
  open: boolean;
  bridge: Bridge;
  children: ReactNode;
};

// モニターを開閉するボタン
export function OpenButton({ id, panel, open, bridge, children }: OpenButtonProps): ReactNode {
  return (
    <button
      type="button"
      id={`open-${id}`}
      aria-expanded={open}
      aria-controls={open ? `monitor-${id}` : undefined}
      {...focusProps(bridge, panel, id)}
      onClick={() => bridge.toggle(id)}
    >
      {children}
    </button>
  );
}

type MonitorProps = {
  id: number;
  title: string;
  heading: "h2" | "h3"; // 層が深いモニターほど下の見出しにする
  bridge: Bridge;
  children?: ReactNode;
};

// 開いているモニター 1 枚。開いたら見出しへフォーカスを移す。
// 閉じたときは、中にあったフォーカスが行き場をなくした場合だけ、開いたボタンへ返す(よそにあるフォーカスは奪わない)
export function Monitor({
  id,
  title,
  heading: Heading,
  bridge,
  children,
}: MonitorProps): ReactNode {
  const top = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    top.current?.focus();
    return () => {
      if (document.activeElement === document.body) document.getElementById(`open-${id}`)?.focus();
    };
  }, [id]);
  return (
    <section id={`monitor-${id}`} aria-labelledby={`title-${id}`}>
      <Heading id={`title-${id}`} ref={top} tabIndex={-1} {...focusProps(bridge, id, null)}>
        {title}
      </Heading>
      {children}
      <button type="button" {...focusProps(bridge, id, id)} onClick={() => bridge.toggle(id)}>
        戻る
      </button>
    </section>
  );
}
