# Analysis Viewer ヒストグラム実装設計 04
## UI・暫定Host・結合検証

## 1. 目的

第1〜3単位の契約をUIへ接続し、IntegratedViewer上でHistogram単体を確認できる
暫定Hostを実装する。

## 2. Component

### ValueRangeFilterList

- 行一覧の表示
- 見出しは`Value Range Filter`とし、暫定HostのResultName付きタイトルは表示しない
- 初期6項目を所定順で選択済みにして表示（Abnormality、Size X、Size Y、Gray、Gray Diff、Area）
- 追加・削除・全削除
- 並べ替え
- Hookの状態と操作を子へ渡す

### ValueRangeFilterItem

- 項目選択
- 行削除
- HistogramとSliderの配置
- 選択行のHistogram詳細アイコン／ダイアログを対象行と接続する
- 行状態表示

### DefectHistogramItem

- 棒グラフ
- Y軸の件数目盛りを表示し、左側が見切れない幅・余白を確保
- `numericValueCount`由来の`value(s).`件数をHistogram左上に表示
- カテゴリ凡例はHistogram下部だけに表示し、Chart標準の上部凡例を非表示
- Tooltipはビン範囲・ビン合計の後に、0件ではないカテゴリの件数と構成比を表示する。
  構成比はカテゴリ件数÷ビン合計×100とし、0.1%未満は`<0.1%`、それ以外は小数第1位まで表示
- 選択項目に応じ、Size X／Size Yは`nm`、Areaは`px²`を表示し、Abnormality／Gray／Gray Diffは
  単位を付けない。Lower／Upper、Tooltipのビン範囲、詳細ダイアログの数値範囲へ単位を付ける
- 項目変更時に単位を切り替え、単位表示は値の変換やQuery条件の変更を行わない
- X軸の軸線・目盛り・ラベルは非表示。値範囲はLower／Upper、Slider、Tooltipで確認
- Loading／Empty／Error表示

### Histogram Detail Dialog

- Histogram右上の詳細アイコンから開く
- 対象行の取得済みHistogram結果を使って、ビン範囲・カテゴリ別件数・構成比・合計を拡張表示
- Lower／Upperを編集でき、通常行のSlider状態と双方向同期する
- 独自のHistogram Query、Snapshot、Provider呼び出しを行わない
- Loading／Empty／Errorは対象行と同期し、Empty／Errorでは範囲編集を無効化する

### RangeSlider

- `dataRange`と`selectedRange`の表示
- Lower／Upper数値表示は既存Frontendの方式を維持
- 数値項目の単位をLower／Upper、Tooltipのビン範囲、詳細ダイアログの範囲表示で確認する。
  単位なし項目、項目変更時の単位切替、Query値が変換されないことも確認する
- `dataMin === dataMax`（Model上で`dataRange.lower === dataRange.upper`）の場合、
  実データ値を維持しSlider内部に限り仮想上限を利用
- 入力イベント通知

ComponentはAtom、Provider、APIを直接参照しない。

表示挙動の参照元は、共有モック版の
`blueprints/defect_filter_gui/templates/defect_filter_gui/recipe_result.html`
（`renderBars`、`loadRowHistogram`）および
`blueprints/defect_filter_gui/services/defect_filters.py`（`compute_histogram`）とする。
モック版ではEmpty時もChartの`No data`表示と無効なSliderを残すが、Analysis Viewerでは
確定した表示仕様に従い、Emptyメッセージだけを表示してHistogram・件数・Sliderを隠す。
また、モック版の`min === max`は`min + 1`をRangeにも使うため、仮想上限をSlider内部だけに限定する。
モック版には`Count`のY軸タイトルがあるが、画面確認で確定した表示仕様に従い軸タイトルは
追加しない。X軸の軸線・目盛り・ラベルは隠し、Y軸の件数目盛りは見切れないよう表示する。

## 3. 状態表示

- 初期6行：Snapshot準備中は選択済み項目を保持し、List全体と各行をLoading表示する。
  Snapshot準備完了後にのみ、各Histogramを上から順に取得
- `unconfigured`：追加した項目未選択行に限り、項目選択UIのみ
- `loading`：直前Histogramを表示せずLoading
- `ready`：HistogramとSliderを表示
- `empty`：`No matching values.`相当のみ表示。Histogram・件数・Sliderは非表示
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
- Histogram左上のvalue件数、Empty表示、凡例位置、Tooltip内容と0件カテゴリ除外
- 見出しが`Value Range Filter`でResultName付きタイトルが出ない
- X軸非表示、Y軸件数目盛りと見切れない左余白
- 詳細アイコン／ダイアログ、結果再利用、Lower／Upper双方向同期、行状態との同期
- Lower／Upper表示の維持、`dataMin === dataMax`時のSlider内部仮想上限
- Result変更による初期化
- 既存IntegratedViewerの既存機能への非影響

## 6. 完了条件

- IntegratedViewer上で手動確認できる
- Componentテストと結合確認が通過する
- Loading／Empty／Errorが設計どおり表示される
- ready時の件数表示とEmpty時のHistogram・件数・Slider非表示が設計どおりである
- 凡例、Tooltip、Slider数値、定数値Range、軸表示が確定した画面仕様と一致する
- 見出し、X軸／Y軸、詳細Histogramダイアログの仕様が確定した画面仕様と一致する
- 次工程へ画面確認結果、既知の制約、変更ファイルを引き継ぐ
