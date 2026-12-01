# Analysis Viewer ヒストグラム実装設計 01
## 共通条件接続・Domain

## 1. 目的と対象

本書は、Histogram実装の第1単位を定義する。共通条件設計書を正本とし、
Histogramが利用する接続契約と、Backend／Frontendから独立したDomain型・
条件連鎖・再集計計画を実装する。

対象外：

- Snapshot／Job／HTTP API
- React Component
- Categories／FiltersのUIと内部実装
- `defectClass`へのBackend固有変換

## 2. 前提資料

- `Analysis Viewer 各種連携 共通条件統合・変換 詳細設計書（ドラフト）.md`
- `AnalysisViewerヒストグラム詳細設計書.md`

共通条件の正本は共通条件設計書とする。Histogram側で
`DefectFilterConditionSet`を再定義・保存しない。

## 3. Histogram接続契約

親FeatureからHistogramへ渡される条件は次の契約とする。

```ts
type DefectHistogramConditionInput = {
  filterConditions: DefectFilterCondition[];
  categoryConditions: DefectCategoryCondition[] | null;
  sliderConditions: SliderCondition[];
  conditionVersion: number;
};
```

Categories／Filtersの条件論理や`defectClass`変換は本単位では扱わない。
初期Histogramでは`filterConditions`を空配列、未適用の`categoryConditions`を`null`で受け取る。
共通条件設計書に従い、`categoryConditions: null`はカテゴリ条件なし、
`categoryConditions: []`は該当カテゴリなし（0件）を表す。Histogramは両者を区別したまま
Queryへ渡し、空配列を全件取得へフォールバックさせない。

## 4. Domain型

```ts
type SnapshotReference = {
  snapshotSetId: string;
  snapshotId: string;
};

type NumericRange = {
  lower: number;
  upper: number;
};

type SliderCondition = {
  field: DefectHistogramField;
  lower: number;
  upper: number;
};

type ValueRangeFilterItemStatus =
  | "unconfigured"
  | "loading"
  | "ready"
  | "empty"
  | "error";
```

Item／List Model、`DefectHistogramQuery`、`DefectHistogramResult`は正式設計書の
定義に従う。List ModelとSnapshot準備境界では既存画面から得られる`resultName: string`
を使用する。ResultPathの解決とSnapshot共有キーの生成はBackendの責務とする。

## 5. 条件連鎖

- 行NのHistogramには、親Feature条件とNより前の有効なSlider条件を適用する
- 行N自身のSlider条件は行NのHistogramへ適用しない
- 全範囲、未設定行、Empty行から条件を生成しない
- Error行は最後に確定した`sliderCondition`があれば後続行へ維持する
- Slider条件は上下端を含む
- 条件は行順に保持する

実装する純粋関数：

```ts
getPriorSliderConditions(rows, rowIndex): SliderCondition[]
buildDefectHistogramQuery(context, row, priorSliderConditions)
getRecalculationStartIndex(operation, rowCount)
```

## 6. 行操作と再集計開始位置

| 操作 | 開始位置 |
|---|---:|
| Slider変更 | 変更行 + 1 |
| 項目変更 | 変更行 |
| 行削除 | 削除位置 |
| 並べ替え確定 | 0 |
| 全範囲リセット | 0 |

項目変更時はRangeを全範囲へ初期化する。追加行は`unconfigured`とし、
項目選択前のQueryを実行しない。

## 7. 完了条件

- 型が共通条件契約と矛盾しない
- 純粋関数に副作用がない
- 自行条件除外、先行条件抽出、全範囲除外をテストする
- 行操作ごとの再集計開始位置をテストする
- 次工程へ渡す型名・公開関数名・テスト結果を引き継ぎ書へ記載する
