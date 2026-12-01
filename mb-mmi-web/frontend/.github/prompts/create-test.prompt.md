---
agent: 'agent'
description: '現ブランチの修正内容でユニットテストに反映する'
tools: ['search', 'todo', 'edit', 'read', ]
---

### 目的
- 現在のブランチで変更したコード(*.ts, *.tsx)について、以下を自動生成・補助する。
  - 新規ユニットテストの追加
  - 既存ユニットテストの更新
  - 破壊的変更に対する期待値の見直し
  - 変更箇所以外の処理についても不足しているユニットテストがあれば追加
- 振る舞い（behavior）重視・ユーザ視点でテストを記述し、実装詳細に依存しすぎない。
- 可読性・保守性を重視し、`copilot-instructions.md` に沿った命名・構成にする。
- 最初に変更したコードの一覧および変更概要を表示する

### 前提
- `copilot-instructions.md` に記載されたテストルールに従う。

### テスト構造
- テストの説明、コメントは日本語で記述
- describe 単位で対象と主要機能をグルーピング
- test で具体的な振る舞いを記述
- AAA パターン（Arrange-Act-Assert）で段落コメントを付与
- アサーションは vitest を活用。`@testing-library/jest-dom`は使用しない。

### ユーザーインタラクション
- 基本操作は `userEvent` を優先。DOM直接操作が必要な場合のみ `fireEvent` を使用
- 右クリックメニュー表示: `await user.pointer({ keys: "[MouseRight>]", target: element })`
- 複数選択: `fireEvent.click(element, { ctrlKey: true })`

### テストライフサイクル
- cleanup と vi.clearAllMocks() は afterEach で test毎に実施

### 依存・モック方針
- @testing-library/react を使用。
- 外部通信は、`lib/ky` のモックを作成して対応する。fetch/axios などは 実呼び出し禁止。
  ```typescript
  import { ky } from "lib/ky";
  // 正常応答
  const jsonResult = { value: 1 };
  const postSpy = vi.spyOn(ky, "post").mockReturnValue({
    json: () => Promise.resolve(jsonResult),
  } as ReturnType<typeof ky.post>);

  // AbortError応答
  vi.spyOn(ky, "post").mockImplementation(() => {
    throw abortError;
  });
  // HttpError応答
  const response = new Response("Not Found", { status: 404 });
  const request = new Request("http://test/delete-queue/abc/lock");
  const notFoundError = new HTTPError(response, request, {
    method: "POST",
    retry: { limit: 0 },
    prefixUrl: "",
    onDownloadProgress: undefined,
  });
  vi.spyOn(ky, "post").mockImplementation(() => {
    throw notFoundError;
  });
  ```
- 日時・乱数は vi.setSystemTime / vi.spyOn(Math, 'random') などで制御。
- モックの解放(vi.restoreAllMocks)等の全てのテストで実施する必要がある処理は `~/test/vitest.setup.ts` に記述。
- `jotai`の`atom`を使用する場合は、下記のようにrender時に `~/utils/asyncProviderWrapper.tsx`を`wrapper`として指定。
  ```typescript
  import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";
  renderHook(() => useIdw(), {wrapper,});
  ```
- spy したフック・関数(モック)が想定通りの引数で呼ばれることを検証する。全てのテストではなく必要最低限で良い。
  ```typescript
  expect(useSearchResultsSpy).toHaveBeenCalledWith(getToolData);
  expect(deleteToolData).toHaveBeenCalledWith(["tool1"]);
  ```
- モックの戻り値検証では型アサーションより実行時チェックを優先
  ```typescript
  const toastProps = toastSpy.mock.calls.at(-1)?.[0];
  expect(toastProps).toBeDefined();
  if (!toastProps) throw new Error("toastProps undefined");
  expect(toastProps.severity).toBe("success");
  ```
- MUIコンポーネントの操作・検証が複雑になる場合は、モックに置き換えて引数検証で対応する
  - MUIコンポーネントのモックは通常の`vi.spyOn`だとHoistの問題でうまくいかないため、`src/test/captureMock.ts`を利用して行う。利用方法については`captureMock.ts`のコメントを参照。


### カバレッジ
- 正常系・主要異常系を網羅
- 境界値テスト: 数値の最小値・最大値・0・負数、配列の空・1要素・多数要素、文字列の空文字・最大長などを検証
- 条件分岐の網羅: if/else、switch/case、三項演算子、論理演算子（&&、||）の全分岐パターンを検証
- エッジケース: undefined/null、空配列/空オブジェクト、想定外の型や値の組み合わせを検証
- スナップショットによる検証は行わない
- UI要素の取得は確実にある要素の場合は `getByXXX`で取得するが、要素の有無を検証する場合は、`queryByXXX`で取得して null検証できるようにすること

### DataGrid コンポーネント固有のテスト方針
- ヘッダーツールバーとロケール設定をモックして仕様変更に強いテストにする
  ```typescript
  vi.mock("~/components/elements", async () => {
      const actual = await vi.importActual<typeof import("~/components/elements")>("~/components/elements");
      return {
          ...actual,
          ColumnAndFilterToolBar: () => <div data-testid="column-filter-toolbar">Mocked Toolbar</div>,
          sortToolTipText: { columnHeaderSortIconLabel: "MockSort" },
      };
  });
  ```
- カラム定義検証には `~/utils/testDataGridColumns` のヘルパーを使用
  - `assertDataGridColumns(screen, expectedColumns)`: カラムの順序とヘッダーテキストを検証
  - `getColumnSort(headers, field)`: 初期ソート状態を検証
  - 期待値は初期表示の可視カラムのみ指定（非表示カラムは除外）

