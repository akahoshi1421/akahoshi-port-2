import react from "@vitejs/plugin-react";
import { defineConfig } from "vite-plus";

// 各プラグインの ESLint 版 recommended のうち、Oxlint の correctness 分類に入っていないルール。
// Oxlint には recommended というまとまりがないので、ここで 1 つずつ有効にする。
// Oxlint にまだないルール(jsdoc/require-jsdoc、import/no-unresolved、react/prop-types、react/no-deprecated など)は入れられない
const RECOMMENDED = [
  // typescript-eslint
  "no-var",
  "prefer-const",
  "prefer-rest-params",
  "prefer-spread",
  "typescript/ban-ts-comment",
  "no-array-constructor", // Oxlint では本体側のルールが TypeScript 版を兼ねる
  "typescript/no-empty-object-type",
  "typescript/no-explicit-any",
  "typescript/no-namespace",
  "typescript/no-require-imports",
  "typescript/no-unnecessary-type-constraint",
  "typescript/no-unsafe-function-type",
  // eslint-plugin-jsdoc(TypeScript 向けの recommended。型は JSDoc に書かせない)
  "jsdoc/check-access",
  "jsdoc/empty-tags",
  "jsdoc/require-param",
  "jsdoc/require-param-description",
  "jsdoc/require-param-name",
  "jsdoc/require-returns",
  "jsdoc/require-returns-description",
  "jsdoc/require-throws-type",
  "jsdoc/require-yields-type",
  // eslint-plugin-import
  "import/named",
  "import/export",
  "import/no-named-as-default",
  "import/no-named-as-default-member",
  "import/no-duplicates",
  // @vitest/eslint-plugin
  "vitest/no-commented-out-tests",
  "vitest/no-identical-title",
  "vitest/no-import-node-test",
  "vitest/no-interpolation-in-snapshots",
  "vitest/no-mocks-import",
  "vitest/no-unneeded-async-expect-function",
  "vitest/prefer-called-exactly-once-with",
  // eslint-plugin-react。react-in-jsx-scope だけは入れていない(いまの JSX は React の import が要らないため)
  "react/display-name",
  "react/jsx-no-comment-textnodes",
  "react/jsx-no-target-blank",
  "react/no-unescaped-entities",
  "react/no-unknown-property",
  "react/require-render-return",
  // eslint-plugin-jsx-a11y の recommended は、すべて correctness に入っている
];

export default defineConfig(({ mode }) => ({
  // React Compiler で、コンポーネントのメモ化を自動でかける(useMemo や useCallback を手で書かない)。
  // Rust 版(oxc-transform-react)を使っている。プラグイン側ではまだ実験的な扱いなので、
  // 不具合が出たら Babel 版(babel-plugin-react-compiler)に切り替える。
  // logDiagnostics: コンパイルを見送ったコンポーネントがあれば、ビルド時に知らせる
  // テストでは外す: テストするのは React を使わない src/core だけで、プラグインがあると
  // mutator がカバレッジを取れなくなる(どの変異も「テストが通らない」と判定される)
  plugins: mode === "test" ? [] : [react({ compiler: { logDiagnostics: true } })],
  fmt: {},
  lint: {
    // unicorn と oxc は Oxlint が既定で有効にしているプラグイン。plugins を書くと既定が消えるので並べ直している。
    plugins: ["unicorn", "oxc", "typescript", "jsdoc", "import", "vitest", "react", "jsx-a11y"],
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    categories: { correctness: "error" },
    rules: {
      ...Object.fromEntries(RECOMMENDED.map((rule) => [rule, "error"])),
      "vite-plus/prefer-vite-plus-imports": "error",
      // TSDoc を書いても行数の上限に響かないよう、コメントは数えない
      "max-lines": ["error", { max: 150, skipComments: true }],
      // 分割代入の引数は、TSDoc の書き方どおり 1 つの @param で説明する(JSDoc の props.name 形式は TSDoc にない)
      "jsdoc/require-param": ["error", { checkDestructured: false }],
      // TSDoc にあって JSDoc にないタグ。使うものだけ足す
      "jsdoc/check-tag-names": ["error", { definedTags: ["remarks", "typeParam"] }],
      complexity: ["error", { max: 5 }],
    },
    options: { typeAware: true, typeCheck: true },
  },
  test: { include: ["src/**/*.test.ts"] },
}));
