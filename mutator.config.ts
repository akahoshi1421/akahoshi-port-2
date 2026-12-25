import { defineConfig } from "@mizchi/mutator";

export default defineConfig({
  // DOM も WebGL も使わないロジックだけを対象にする。描画まわりは単体テストで確かめられないので外す
  include: ["src/core/**/*.ts"],
  // 未使用の変数をエラーにする設定のままだと、動くはずのミュータントが型エラー扱いで除外されてしまう
  typecheckTsconfig: "tsconfig.mutants.json",
});
