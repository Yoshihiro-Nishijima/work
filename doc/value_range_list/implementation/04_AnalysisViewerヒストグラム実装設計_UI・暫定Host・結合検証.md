# Analysis Viewer ヒストグラム実装設計 04
## UI・暫定Host・結合検証

## 1. 目的

第1〜3単位の契約をUIへ接続し、IntegratedViewer上でHistogram単体を確認できる
暫定Hostを実装する。

## 2. Component

### ValueRangeFilterList

- 行一覧の表示
- 初期6項目を所定順で選択済みにして表示（Abnormality、Size X、Size Y、Gray、Gray Diff、Area）
- 追加・削除・全削除
- 並べ替え
- Hookの状態と操作を子へ渡す

### ValueRangeFilterItem

- 項目選択
- 行削除
- HistogramとSliderの配置
- 行状態表示

### DefectHistogramItem

- 棒グラフ
- 凡例
- Tooltip
- Loading／Empty／Error表示

### RangeSlider

- `dataRange`と`selectedRange`の表示
- 下限・上限入力
- 入力イベント通知

ComponentはAtom、Provider、APIを直接参照しない。

## 3. 状態表示

- 初期6行：Snapshot準備中は選択済み項目を保持し、List全体と各行をLoading表示する。
  Snapshot準備完了後にのみ、各Histogramを上から順に取得
- `unconfigured`：追加した項目未選択行に限り、項目選択UIのみ
- `loading`：直前Histogramを表示せずLoading
- `ready`：HistogramとSliderを表示
- `empty`：No data相当、Slider無効
- `error`：Error表示、Slider無効
- Snapshot準備Error：List全体Error

## 4. 暫定Host

IntegratedViewerへ専用Featureを接続する。既存IntegratedViewer Histogramの
Filter Operator連携は変更しない。初期Histogramでは`filterConditions`を空配列、
`categoryConditions`を`null`で渡す。`categoryConditions: []`は該当カテゴリなし
（0件）を表し、初期の条件なし状態には使用しない。

Hostは既存画面から取得した`resultName`とSnapshot準備状態をFeatureへ渡し、
Featureが公開するListを描画する。`device`／`path`をHostやFrontendで合成しない。
`resultName`は既存画面のURL／Result状態から取得し、Snapshot準備APIへ渡す。

## 5. 結合検証

- 初期6行の表示
- 初期6項目が正しい順序で選択済みで表示され、Snapshot準備完了後にHistogramを取得する
- 未設定行への項目追加
- Slider変更による後続行の再集計
- 項目変更、削除、並べ替え、全削除
- Snapshot準備中／失敗
- Empty／Error
- Result変更による初期化
- 既存IntegratedViewerの既存機能への非影響

## 6. 完了条件

- IntegratedViewer上で手動確認できる
- Componentテストと結合確認が通過する
- Loading／Empty／Errorが設計どおり表示される
- 次工程へ画面確認結果、既知の制約、変更ファイルを引き継ぐ
