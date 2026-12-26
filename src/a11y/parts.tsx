import { type ReactNode, useEffect, useRef } from "react";

/** a11y 用の DOM から見た、Three.js 側の窓口。 */
export type Bridge = {
  /**
   * 開いているサブモニターが変わったときに呼ぶ関数を登録する。
   *
   * @param listener - 変わるたびに呼ぶ関数
   * @returns 登録を取り消す関数
   */
  subscribe: (listener: () => void) => () => void;
  /**
   * 開いているサブモニターの番号を得る。
   *
   * @returns 番号の配列。変わるたびに新しい配列になる
   */
  getOpen: () => readonly number[];
  /**
   * モニターを開閉する。
   *
   * @param i - モニターの番号
   */
  toggle: (i: number) => void;
  /**
   * キーボードのフォーカスが移ったことを伝える。
   *
   * @param panel - フォーカスのあるモニターの番号(メインは -1)
   * @param button - そのモニターの中で強調するボタンの番号。なければ null
   */
  showFocus: (panel: number, button: number | null) => void;
  /** フォーカスの印を消す。 */
  hideFocus: () => void;
  /**
   * モニターの中身をスクロールする。
   *
   * @param panel - モニターの番号(メインは -1)
   * @param d - スクロールする量(canvas 上の px)。下が正
   */
  scroll: (panel: number, d: number) => void;
};

// 最後の操作がキーボードかどうか。:focus-visible は、スクリプトで移したフォーカスにも付くので使えない
let byKeyboard = false;
/**
 * 最後の操作がキーボードかどうかを書き換える関数を作る。
 *
 * @param value - キーボードの操作なら true
 * @returns イベントのたびに呼ぶ関数
 */
const track = (value: boolean) => () => {
  byKeyboard = value;
};
addEventListener("keydown", track(true), true);
addEventListener("pointerdown", track(false), true);
// ほかのウィンドウから戻ると、フォーカスのある要素に focus がもう一度届く。
// 切り替えに使った修飾キーをキーボード操作と数えないよう、離れるときに戻しておく
addEventListener("blur", track(false));

/**
 * フォーカスの移動を canvas 側に伝える、要素の属性を作る。
 *
 * @remarks
 * キーボードでフォーカスが来たときだけ、canvas 側にも見えるようにする。
 * マウスやタッチで開閉したときのフォーカス移動では、canvas の表示を動かさない。
 *
 * @param bridge - Three.js 側の窓口
 * @param panel - 要素が載っているモニターの番号(メインは -1)
 * @param button - canvas 側で印を付けるボタンの番号。なければ null
 * @returns 要素に渡す onFocus と onBlur
 */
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

/**
 * モニターを開閉するボタン。
 *
 * @param props - 開閉する相手とボタンの状態。中身は {@link OpenButtonProps}
 * @returns button 要素
 */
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

/**
 * 開いているモニター 1 枚。見出し、中身、戻るボタン。
 *
 * @remarks
 * 開いたら見出しへフォーカスを移す。
 * 閉じたときは、中にあったフォーカスが行き場をなくした場合だけ、開いたボタンへ返す(よそにあるフォーカスは奪わない)。
 *
 * @param props - モニターの番号・題名・中身。{@link MonitorProps}
 * @returns section 要素
 */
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
