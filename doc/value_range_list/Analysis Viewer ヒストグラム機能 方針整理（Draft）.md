# Analysis Viewer ヒストグラム機能 方針整理（Draft）

## 1. 目的

新規画面 **Analysis Viewer** の「絞り込み条件エリア」を開発する。

初期実装はヒストグラム機能から開始し、将来的に Categories、Filters、Wafer Map、結果一覧へ段階的に連携する。

## 2. 各資料・画面の位置付け

| 対象 | 位置付け |
|---|---|
| IntegratedViewer | 既存画面。ヒストグラムの実装方式・共通部品・技術パターンを参考にする |
| モック版 | Analysis Viewerの画面構成・操作仕様・複数Histogramの連動仕様を参考にする |
| Analysis Viewer | IntegratedViewerとは画面単位で独立した新規画面 |
| IntegratedViewerへの暫定組み込み | Analysis Viewer完成前の画面確認用。正式配置ではない |

Analysis Viewerは、IntegratedViewerの派生画面としてではなく、独立Feature／独立Layoutとして設計する。

## 3. Analysis Viewerの画面構成

```text
Analysis Viewer
├─ 絞り込み条件エリア
│  ├─ Categories
│  ├─ Filters
│  └─ Value Range Filter（Histogram）
├─ 欠陥確認エリア
│  └─ Wafer Map
├─ 検査情報表示エリア
└─ 欠陥詳細表示エリア
```

導線は、Result一覧から対象Resultを右クリックし、Analysis Viewerを別ブラウザタブで開く方式を想定する。

## 4. IntegratedViewer版との差分

| 観点 | IntegratedViewer版 | Analysis Viewer版 |
|---|---|---|
| 画面 | 既存IntegratedViewer | 新規Analysis Viewer |
| Histogram配置 | レーダーマップ下部 | 左側の絞り込み条件エリア |
| 起動 | DataGridのFilterItemから追加 | Value Range Filter行として表示 |
| 初期表示 | Histogramなし | モック版では複数行を初期表示 |
| 行の意味 | 独立したHistogram Item | 順序付きの範囲Filter行 |
| Slider | 範囲別件数確認 | 後続Histogramの母集団、将来はWafer Map条件 |
| 複数Item | 基本的に独立 | 先行行の範囲条件を後続行へ連鎖 |
| Map連携 | 既存仕様ではSliderを反映しない | 将来的に範囲条件をWafer Mapへ反映 |
| FILTERS | Histogram起動時の単一FilterItem | 結果一覧・Wafer Map・Histogramへ共通適用予定 |

## 5. モック版で確認できたHistogram仕様

### 5.1 Value Range FilterとHistogramの関係

Value Range Filterは親Panelであり、その中に複数の範囲Filter行を持つ。

```text
Value Range Filter
├─ Value Range Filter Row
│  ├─ 対象項目プルダウン
│  ├─ Histogram
│  ├─ カテゴリ凡例
│  └─ 範囲Slider
├─ Value Range Filter Row
└─ ...
```

各Histogramは独立した分析グラフではなく、**範囲条件を設定するFilter行の一部**として扱う。

### 5.2 初期表示

モック版では、初期表示時に以下の6項目が表示される。

- Abnormality
- Size X
- Size Y
- Gray
- Gray Diff
- Area

初期6項目も通常のFilter行であり、特別扱いではない。

### 5.3 行の操作

初期行を含め、各行は以下の操作対象となる。

- 対象項目の変更
- 行単位の削除
- 行の追加
- ドラッグによる並べ替え
- 範囲のリセット
- 全行の範囲リセット
- 全行削除

`REMOVE ALL`では初期6行を含めて全行を削除する。ただし、Value Range Filterの親Panel自体は残り、空の状態になる。

`RESET ALL RANGES`では行を削除せず、各行の範囲だけを全体範囲へ戻す。

## 6. 複数Histogramの連動仕様

モック版では、Histogramは全件を常に独立集計するのではなく、行順に応じて連鎖する。

```text
基準データ
  ↓
Histogram Row 1
  ↓ Row 1の範囲条件
Histogram Row 2
  ↓ Row 1・2の範囲条件
Histogram Row 3
```

各行の母集団は次のとおり。

```text
自分のHistogramの母集団
= 基準データ
+ 自分より前にある行の有効な範囲条件
```

自分自身の範囲条件と、後続行の条件は含めない。

行の範囲変更、削除、並べ替え、項目変更が発生した場合、影響を受ける後続行を再集計する。

行の並び順は、表示順であると同時に、条件適用順でもある。

## 7. FILTERS調査結果

モック版の主FILTERSは、Histogram専用ではない。

```text
主FILTERS
├─ 結果一覧
├─ Wafer Map
└─ Histogramの基準母集団
```

主FILTERSとValue Range Filterの範囲条件は、結果一覧とWafer Mapへ合成して適用される。

Histogramについては、次のように扱われる。

```text
Histogram Rowの母集団
= 主FILTERS
+ 先行Value Range Filterの範囲条件
```

したがって、主FILTERSは3機能横断の機能であり、後から導入すると影響範囲が大きい。

## 8. 初期実装の進め方

当面は、主FILTERSを適用しない。

```text
基準データ = 全件スナップショット
```

この基準データに対して、Value Range Filter間の連鎖だけを実装する。

```text
全件スナップショット
  ↓
Histogram Row 1
  ↓
Histogram Row 1の範囲
  ↓
Histogram Row 2
```

この段階では、以下を後回しにする。

- 主FILTERS
- Categoriesとの連携
- 結果一覧との連携
- Wafer Mapとの連携
- Atomを介した他Featureへの実条件反映
- 既存FILTER条件との統合
- Analysis Viewer正式画面への組み込み

なお、Atomの接続境界と共通条件の公開自体は、将来連携に備えて初期実装から用意する。初期段階では、Wafer Map・Defect Listへの実反映を行わない。

## 9. 機能実装の優先順位

### ① Histogram

まず、絞り込み条件エリア内で完結する以下を実装する。

- 全件スナップショット
- 初期Histogram行
- 行追加・削除
- 項目変更
- 行並べ替え
- カテゴリ別表示
- Sliderによる範囲指定
- 先行行条件の後続行への連鎖
- 後続行の再集計
- Loading／Empty／Error表示

### ② Categories

次に、カテゴリ選択を追加する。

- カテゴリ選択状態
- Histogramへの反映
- 共通条件モデルへの変換
- カテゴリ表示色・表示順

### ③ Filters

次に、主FILTERSを導入する。

- FILTERSの状態管理
- Histogram母集団への適用
- Categoriesとの条件合成
- 各機能への共通条件モデル

### ④ 各種連携

最後に、共通条件を各機能へ実反映する。

- Histogramの再集計
- 結果一覧の再取得
- Wafer Mapの再取得
- 条件変更時の同期
- Loading／Error状態の整合

## 10. 仮設計する状態モデル

初期実装では、実際の画面間連携を行わなくても、将来の拡張境界を意識する。

```text
AnalysisFilterState
├─ histogramConditions
├─ categoryConditions
└─ mainFilterConditions
```

Histogram内部は、次のような順序付き行モデルを想定する。

```text
HistogramRow
├─ rowId
├─ field
├─ histogramResult
├─ selectedRange
├─ rangeCondition
└─ order
```

Histogram行の初期状態と集計状態は、次のように区別する。

```text
初期6行（項目選択済み）
  → Loading
  → Success / Empty / Error

追加行（項目未設定）
  → Unconfigured
  → 項目選択
  → Loading
  → Success / Empty / Error
```

- `Unconfigured`：項目未設定のため、Histogram集計を実行しない。項目選択を促す表示とする。
- `Loading`：対象行の集計中であることを表示する。行自体と行操作領域は維持する。
- `Success`：Histogram、`value(s)`件数、Slider、カテゴリ表示を表示する。
- `Empty`：集計は成功したが対象項目の有効な数値がない状態。HistogramとSliderは表示せず、対象データなし／数値データなしを表示する。
- `Error`：対象行の集計に失敗した状態。行は維持し、エラー内容を表示する。他行の表示は継続可能とする。

項目変更、先行行のRange変更、行削除、並べ替え、Result変更などで再集計する場合は、影響対象行を`Loading`へ遷移させ、完了後に結果状態へ遷移する。自分のRange条件は自分のHistogram集計へ適用しないため、自分のSlider変更では原則として後続行を再集計する。

将来的には、次のような統合条件を生成する。

```text
AnalysisFilterState
  ↓
Result List Query
Wafer Map Query
Histogram Query
```

ただし、初期Histogram実装では、この統合条件を外部へ渡さず、Histogram内部の集計だけに使用する。

共通条件のAtom境界は初期実装から用意するが、初期段階では実際のWafer Map・Defect Listへの反映は行わない。

## 11. 暫定確認方法

Analysis Viewer本体が未実装の期間は、IntegratedViewerの既存領域を一時的に借用して画面確認する。

ただし、以下を守る。

- IntegratedViewer版ヒストグラムの仕様を直接変更しない
- Analysis Viewer用Featureを独立して実装する
- IntegratedViewer側にはPreview用Hostを用意する
- Analysis Viewer完成後は正式Layoutから同じFeatureを呼び出す

```text
AnalysisViewerHistogramFeature
├─ AnalysisViewer正式Host
└─ IntegratedViewer暫定PreviewHost
```

## 12. 現時点の結論

現時点では、次の方針で認識を合わせる。

1. Analysis ViewerはIntegratedViewerとは別画面として作成する
2. 見た目はMUI基盤で実装する
3. 機能仕様は可能な限りモック版へ寄せる
4. まずHistogramだけを実装する
5. 基準データは全件スナップショットとする
6. 複数Histogramは順序付きで連鎖させる
7. 主FILTERSは3機能横断のため後回しにする
8. CategoriesをHistogramの次に実装する
9. Filtersを最後に実装する
10. Analysis Viewer完成前はIntegratedViewerへ間借りして確認する
11. 将来連携のため、状態モデルとFeature境界だけは先に仮設計する

## 13. 共通クエリ方針

Categories、主FILTERS、HistogramのValue Range条件は、いずれも同じ欠陥レコードを対象とする条件である。そのため、機能ごとに個別の条件形式を持たせるのではなく、共通の条件モデルへ集約する。

```text
共通条件モデル
├─ Categories条件
├─ 主FILTERS条件
└─ 先行HistogramのRange条件
          ↓
共通クエリ条件生成
          ↓
機能別の取得・集計
├─ 結果一覧
├─ Wafer Map
└─ Histogram
```

設計上は、以下を分離する。

- **共通化するもの**：欠陥データに対する条件モデル、条件の妥当性検証、クエリ条件への変換
- **機能ごとに分けるもの**：結果一覧の取得、Wafer Map用データ取得、Histogramの集計・ビン生成
- **Histogram固有のもの**：行順による先行Range条件の合成、後続行の再集計

初期Histogram実装では、全件スナップショットを共通条件モデルの基準データとする。主FILTERSやCategoriesを未導入の間も、将来それらを追加できるよう、Histogramの集計処理が画面固有の条件形式へ直接依存しない構造にする。

なお、共通条件モデルを採用することは、すべての機能で単一のAPIや単一のSQLを使用することを意味しない。条件生成は共通化し、取得するデータ形式や集計処理は各機能の責務として分離する。

## 14. 詳細設計へ引き継ぐ事項

- 全件スナップショットの取得・更新タイミング
- スナップショットとResult再読込の関係
- Categoriesの具体的な絞り込み対象と適用範囲
- 共通条件モデルの項目、型、妥当性検証
- 共通条件モデルからバックエンドクエリ条件への変換方式
- Histogram範囲条件をWafer Mapへ渡すAtomの具体設計
- 主FILTERSとHistogram／Categories条件の合成規則の具体化
- Analysis Viewer正式Layoutの配置仕様

※方針レベルでの主要論点は後続の「追加確認による論点の絞り込み」で確認済み・保留に整理する。

## 15. Value Range Filter化に伴うIntegratedViewer版からの変更点

Analysis Viewer版では、IntegratedViewer版のHistogramを画面へ単純移植するのではなく、複数の範囲条件を管理する`ValueRangeFilterList`の子要素として再構成する。

```text
ValueRangeFilterList
└─ ValueRangeFilterItem
   ├─ 項目選択
   ├─ DefectHistogramItem
   │  ├─ Histogram
   │  └─ カテゴリ凡例
   └─ RangeSlider
```

### 15.1 主な変更点

| 観点 | IntegratedViewer版 | Analysis Viewer版 |
|---|---|---|
| 親コンポーネント | Histogram Panel | ValueRangeFilterList |
| 1件の単位 | Histogram Item | ValueRangeFilterItem |
| Sliderの責務 | Histogram Item内の表示・範囲操作 | ValueRangeFilterItemの範囲条件 |
| Histogram Item | グラフとSliderを含む | グラフ表示に集中 |
| 複数Item | 基本的に独立 | 行順に応じて条件を連鎖 |
| 項目選択 | FilterItem起点の既存導線 | 各ValueRangeFilterItem内で管理 |
| 初期状態 | Histogramなし、または追加起点 | 複数行を初期表示 |
| 行操作 | Item単位の追加・削除 | 行追加・削除・並べ替え・全件操作 |
| データ基準 | Itemごとの取得 | 共通スナップショットを基準に行ごとに集計 |
| 外部連携 | 既存画面・既存Filterに依存 | 共通条件モデルへ接続可能な境界を持つ |

### 15.2 再利用するものと新設するもの

既存のHistogram描画、カテゴリ凡例、Loading／Empty／Error表示、クエリの世代管理などは再利用候補とする。一方、以下はAnalysis Viewer版で新たに設計する。

- `ValueRangeFilterList`の行一覧管理
- `ValueRangeFilterItem`の行レイアウト
- 初期6行の生成
- 行順と条件適用順の管理
- 先行行の範囲条件の合成
- 行操作時の後続行再集計
- 全件スナップショットの保持と更新
- 将来のCategories／Filters／Wafer Map／Defect Listへの条件出力境界

## 16. モック版との差分

### 16.1 Histogramの項目選択肢

モック版では、主Filtersと同じ項目リストをHistogramの項目選択に使用しているため、非数値項目も選択肢に含まれる。しかし、HistogramとRange Sliderは数値の最小値・最大値・分布を扱う機能である。

Analysis Viewer版では、不要な入力や非数値項目に対する個別の制御処理を増やさないため、Histogramの項目選択肢を**数値項目に限定する**。

```text
Analysis Viewer版のHistogram選択肢
├─ Abnormality
├─ Size X
├─ Size Y
├─ Gray
├─ Gray Diff
└─ Area
```

この方針により、`Defect ID`、`Defect Class`、`Caught By`などの非数値項目はHistogramの選択対象外とする。これらの項目による条件指定は、将来の主FiltersまたはCategoriesの責務として扱う。

### 16.2 追加行の初期状態

モック版の`ADD RANGE FILTER`では、新しい行に項目リストの先頭項目が選択された状態で追加され、Histogram取得処理が開始される。

Analysis Viewer版では、不要な初回集計を避けるため、追加行の項目を未設定とする。項目未設定の行ではHistogram取得を実行せず、項目選択後に初めてHistogramを集計する。

初期6行については、モック版と同じく以下の項目を明示的に生成する。

- Abnormality
- Size X
- Size Y
- Gray
- Gray Diff
- Area

初期6行は項目選択済みの状態で生成し、画面表示後に各Histogramの集計を開始する。初期6行は、項目選択、範囲変更、削除、並べ替えの対象となる通常のValue Range Filter行である。これに対し、`ADD RANGE FILTER`で追加する行は項目未設定の状態で生成し、項目選択前はHistogram集計を実行しない。

### 16.3 差分の位置付け

この数値項目限定は、モック版の画面仕様をそのまま再現しない意図的な差分である。表示上の選択肢を減らすことで、非数値項目を選択した場合のエラー処理や、Sliderを持てない状態の分岐をAnalysis Viewer版へ持ち込まない。

### 16.4 行追加時のデータ取得

モック版では、`ADD RANGE FILTER`で行を追加すると、その行のHistogram取得処理が開始される。ただし、Analysis Viewer版では、行追加のたびに基準データをAPIから再取得する方式は採用しない。

```text
Analysis Viewer初期化
  └─ 基準スナップショットを取得

ADD RANGE FILTER
  └─ 未設定行を追加（Histogramは未取得）

項目選択
  └─ 既存スナップショットから選択行のHistogramを集計
```

これにより、行追加・削除・並べ替え・Slider変更では同じスナップショットを再利用する。APIまたはその他のデータ取得処理は、対象ResultでのAnalysis Viewer初期化、対象Resultの切り替え、明示的な再読み込みなどに限定する。

追加行のHistogram計算をバックエンドAPIで実行する構成でも、「基準データの再取得」と「Histogramの再集計」を分離する。将来的にスナップショットをブラウザ側で保持できる場合は、項目選択後の集計をDuckDB WASMなどへ差し替える。

### 16.5 モック版のAPI動作との区別

モック版の行追加時に呼び出されるのは、基準スナップショットを再取得するAPIではなく、追加行の項目に対するHistogram APIである。Histogram APIはバックエンド側で対象データベースを解決し、主Filters等を条件として集計するため、結果として同じデータソースへ都度問い合わせる動作になる。

したがって、モック版については次のように表現する。

```text
行追加
  └─ 追加行のHistogram APIを実行
      └─ バックエンドでHistogramを再集計
```

これは「基準スナップショット自体を再取得する」こととは異なる。Analysis Viewer版では、さらに不要な追加時集計を避け、未設定行を追加して項目選択後に集計する。

## 17. モック版との表示差分

IntegratedViewer版とモック版では、UI基盤や使用するコンポーネントが異なるため、機能仕様だけでなく表示仕様も差分として整理する。モック版の見た目をそのまま再現するのではなく、Analysis ViewerのMUI基盤で実現可能な範囲を確認し、優先度を付けて合わせる。

### 17.1 表示要素ごとの基本方針

| 表示要素 | 方針 |
|---|---|
| 項目名、ボタン名、単位、凡例名 | 可能な限りモック版に合わせる |
| Histogramの見出し・軸表示 | 見出しは`Value Range Filter`。X軸は非表示、Y軸は件数目盛りを維持 |
| 最小値・最大値・件数などの数値 | 表示対象、桁数、丸め、単位を整理して合わせる |
| Sliderの操作範囲・ハンドル | 機能と操作感を優先して合わせる |
| 行の配置、余白、カード、境界線 | モック版を基準にするが、MUIの既存パターンを優先 |
| チャートの色、棒幅、グリッド、ツールチップ | 可能な範囲で合わせる。チャートライブラリの制約は差分として記録 |

### 17.2 差分の分類

表示差分は、次の3種類に分類する。

1. **是正対象**：ラベル誤り、項目名、単位、数値の意味など、利用者の理解に影響する差分
2. **近似対象**：余白、配置、色、サイズなど、MUIで同等の視認性を実現する差分
3. **基盤差として許容**：チャートライブラリやUI基盤の制約により完全一致が難しい差分

特に、IntegratedViewer版の表示をそのまま流用すると、モック版と異なるタイトル、軸ラベル、値の表示形式が残る可能性がある。そのため、`DefectHistogramItem`の再利用範囲は描画ロジックやデータ状態管理を中心とし、表示文言やレイアウトはAnalysis Viewer版で再定義する。

### 17.3 表示仕様の確認結果

画面確認を踏まえ、次の表示仕様を設計方針として確定した。

- Histogram左上に`{numericValueCount} value(s).`を表示する
- 見出しは`Value Range Filter`とし、暫定HostのResultName付きタイトルは表示しない
- X軸の軸線、値目盛り、目盛りラベルは表示しない
- Y軸は件数の意味と目盛りを維持し、見切れないように左余白と軸領域を確保する
- 最小値・最大値・選択範囲は、現在のLower／Upper表示方式を維持する
- Empty時は`No matching values.`相当を表示し、値・Histogram・Sliderを表示しない
- カテゴリ凡例はHistogram下部だけに表示し、チャート上部の標準凡例は表示しない
- Tooltipはビン範囲、カテゴリ別件数、構成比、ビン合計を表示する
- Tooltipでは0件カテゴリを表示しない
- `min === max`では、実データ値を維持し、Slider内部だけ仮想上限を使用する
- 単位が確認できた項目は、`Size X`／`Size Y`に`nm`、`Area`に`px²`を表示する
- `Abnormality`、`Gray`、`Gray Diff`には単位を付けない。未確認項目に単位を推測で追加しない
- 単位はSliderのLower／Upper、Histogram Tooltipのビン範囲、詳細ダイアログの数値範囲に付ける。
  数値の桁数・丸めと既存のLower／Upper表示方式は維持し、単位がある場合は各値に付ける
- 単位は表示上の情報であり、内部の数値、Range条件、Histogram Queryの値を変換しない。
  項目変更時は対応する単位へ切り替える
- X軸は非表示のままとし、単位表示を理由に軸線・目盛り・ラベルを追加しない。
  件数、value(s)、構成比には値項目の単位を付けない
- 現行のAnalysis Viewer選択対象は初期6項目に限定する。既存IntegratedViewerに存在する
  座標などの数値項目は選択対象に含めず、将来追加時に単位の正本仕様を確認する

行追加・未設定行・Loading・Error・Empty時の具体的なレイアウト、MUIテーマの色、
余白、境界線などの実装上の細部は、既存Frontendの表記規則と画面確認結果に基づいて
実装時に確認する。ただし、上記の意味・文言・表示有無は変更しない。

`{件数} value(s).`は、現在のHistogram母集団に含まれる対象項目の非NULL値件数を、
Histogram左上に表示する。主Filters、Categories、先行行のRange条件などにより母集団が
変化した場合は、Histogramの再集計とともに更新する。これは「値の種類数」や
「Histogramのビン数」ではない。項目未設定の行では表示しない。

対象項目の有効な数値が存在しない場合は、モック版に合わせて`No matching values.`
相当のEmpty表示とする。この場合、`value(s)`、Histogram、最小値・最大値、Sliderは
表示せず、Sliderを無効化する。画面文言は既存Frontendの表記規則に従い、必要に応じて
日本語表示へ変換する。

Histogramの最小値・最大値は、同じ母集団に含まれる対象項目の非NULL値から求めた値であり、基準スナップショット全体の固定値ではない。Sliderの初期選択範囲はこの最小値から最大値までの全範囲とし、Slider下部の下限・上限表示は現在選択されている範囲の値を表示する。範囲を変更した場合は、下限・上限を含む条件として後続行へ適用する。対象値が存在しない場合はSliderを無効化し、最小値・最大値および選択範囲の表示は`-`とする。

Sliderの`step`は、操作可能な範囲を原則500分割して算出する（`(max - min) / 500`）。
表示値および入力値は既存Frontendの表示方式を維持し、下限・上限の現在値を
Lower／Upperとして表示する。`min`と`max`が同一の場合は、実データ範囲および画面上の
値は同一値のまま保持し、Slider内部だけ`min + 1`の仮想的な上限を設けて操作可能に
する。仮想上限は実データ値や後続行へ渡す条件値として表示・適用しない。

単位表示はHistogram行の選択項目に応じて切り替える。`Size X`／`Size Y`では
Lower／Upper、Histogramの値範囲、Tooltipのビン範囲に`nm`を付与し、`Area`では
`px²`を付与する。例えば`Area`選択時は、Sliderの値を
`Lower 28 px² to Upper 1538 px²`のように表示する。単位を持たない項目は数値のみを表示し、
単位のない項目へ推測で単位を追加しない。

Histogramのビン数は、対象となる非NULL値件数の平方根を基準に算出し、最小10、最大100の範囲に収める。各ビンは最小値から最大値までの等幅区間とし、集計結果はビン境界配列（ビン数+1個）とビンごとの件数配列（ビン数個）で表す。最大値は最終ビンに含め、ビン境界と件数の対応を崩さない。X軸は対象項目の値の区間、Y軸はその区間に含まれる値の件数を示す。現在の
Analysis Viewer版確認画面に合わせ、X軸の軸線・値目盛り・目盛りラベルは表示しない。
Y軸は件数の目盛りを表示し、左側が見切れないように軸領域とチャート左余白を確保する。
具体的なY軸目盛りの自動配置や棒幅は、チャート基盤による差異を許容する。

### 17.4 検討フェーズと詳細設計の分担

本スレッドでは、IntegratedViewer版とモック版の見た目の差異を把握し、Analysis Viewer版の
確認画面を基準に、利用者の理解に影響する表示仕様を確定する。

#### 本スレッドで検討する範囲

- どの表示要素がIntegratedViewer版とモック版で異なるか
- 表示差異が機能理解や操作性に影響するか
- モック版へ合わせるべき表示要素は何か
- MUIやチャート基盤の差異として許容できる表示要素は何か
- 表示差異が`ValueRangeFilterItem`や`DefectHistogramItem`の責務に影響するか
- 詳細設計で確定すべき表示項目と未確定事項

#### 詳細設計で確定する範囲

- コンポーネントの具体的な配置・サイズ・余白
- フォントサイズ、色コード、境界線などの具体値
- Y軸の目盛り、桁数、丸め、単位の表示仕様
- Slider、Histogram、凡例の正確なレイアウト
- Loading／Empty／Error／未設定行の画面状態
- レスポンシブ時の表示ルール
- MUIコンポーネントおよびチャートライブラリの具体的な実装方法

したがって、「見た目を完全に一致させる」ことを目標にせず、**利用者の理解に必要な
意味・文言・操作関係は合わせ、基盤差による細かな見た目は許容する**。

### 17.5 表示差異と対応方針

表示差異は、単なる見た目の違いと、利用者がデータや操作を誤解する可能性がある違いを分けて扱う。

| 表示観点 | IntegratedViewer版との差異 | モック版との差異 | Analysis Viewer版の対応方針 |
|---|---|---|---|
| 表示単位 | Histogram Item単位 | Value Range Filterの行単位 | `ValueRangeFilterItem`を1行の表示単位とする |
| 行構成 | HistogramとSliderが同一Item内 | 項目選択、Histogram、凡例、Sliderを含む | `DefectHistogramItem`は表示に集中し、Sliderは外側へ配置 |
| 項目選択 | 既存FilterItem起点 | 各Range Filter行に選択欄 | 数値項目のみを選択肢とする |
| 初期表示 | Histogramなし、または追加起点 | 初期6項目を表示 | 初期6行は項目選択済みでHistogramを集計し、追加行は未設定とする |
| 追加操作 | Histogram Item追加 | ADD RANGE FILTER | ValueRangeFilterItemを追加する専用操作とする |
| 見出し | 既存Histogram向け | Value Range Filter | 暫定HostのResultName付きタイトルを廃止し、`Value Range Filter`を表示 |
| X軸 | 既存チャートの軸表示 | 値の目盛り表示 | 軸線・目盛り・ラベルを非表示 |
| Y軸 | 既存チャートの件数軸 | Count目盛り | 件数目盛りを維持し、見切れないレイアウトに調整 |
| 数値表示 | 既存の桁数・丸め | モック版固有の表示 | 最小値、最大値、選択範囲、件数の意味を合わせる |
| カテゴリ凡例 | Histogram内の表示 | 行内にカテゴリ凡例を表示 | 表示有無・文言・色の意味を合わせる |
| Slider | Histogramの付属操作 | Value Range Filter行の条件操作 | `ValueRangeFilterItem`の範囲条件として扱う |
| 行操作 | Item単位 | 追加・削除・並べ替え・全件操作 | モック版の操作関係を優先する |
| Loading／Empty／Error | Item単位の状態 | 行単位の状態 | 行のレイアウトを維持したまま状態表示する |
| 色・余白・境界線 | IntegratedViewer／MUI基準 | モック版基準 | 視認性を優先し、完全一致は求めない |
| チャート表現 | 使用ライブラリ依存 | モック版の描画表現 | 棒グラフ、軸、凡例の意味を合わせ、細部は基盤差を許容 |

#### 対応方針A：必ず合わせる表示

次の表示は、基盤が異なっても意味を一致させる。

- 項目名、ボタン名、操作名
- Histogramの対象項目
- X軸・Y軸が示す内容
- `value(s)`件数、最小値、最大値、選択範囲の意味
- カテゴリ凡例の名称とカテゴリの対応
- Sliderが設定する範囲条件
- Loading、Empty、Errorの状態と利用者への通知

#### 対応方針B：可能な限り近づける表示

次の表示は、モック版を基準にしつつ、MUIの既存レイアウトと整合させる。

- 行内の項目選択、Histogram、凡例、Sliderの配置関係
- タイトルの位置と階層
- HistogramとSliderの幅・高さの比率
- カテゴリ色、棒の色、グリッド線
- 数値ラベルの配置
- 行間、カード、境界線、余白

#### 対応方針C：基盤差として許容する表示

次の表示は、チャートライブラリやMUIの制約を踏まえ、完全一致を必須としない。

- 棒の細かな幅や間隔
- 軸目盛りの自動配置
- ツールチップの外観
- フォントレンダリング
- ピクセル単位の余白や角丸
- レスポンシブ時の折り返しや縮小方法

#### 本スレッドでの整理結果

現時点での表示方針は、**表示の意味と操作関係をモック版へ合わせ、配置・装飾・チャート描画の細部はMUI基盤で可能な限り近づける**とする。完全一致が難しい部分は、機能理解や操作性を損なわない限り、基盤差として許容する。

今回の設計検討で、次の表示仕様を確定した。

- `value(s)`はHistogram左上に表示し、`numericValueCount`を使用する
- Emptyはモック版準拠の`No matching values.`相当とし、`value(s)`、Histogram、
  最小値・最大値、Sliderを表示しない
- Loading／Empty／Error／未設定の文言は既存Frontendの表記規則に合わせ、
  内部エラー詳細は画面へ表示しない
- カテゴリ凡例はチャート上部の標準凡例を表示せず、Histogram下部の凡例だけを表示する
- Tooltipはビン範囲、カテゴリ別件数、カテゴリ構成比、ビン合計を表示し、
  0件カテゴリは表示しない
- Lower／UpperのSlider数値表示は現在の表示方式を維持する
- `min === max`では、実データ値を維持したままSlider内部だけ仮想上限を使用する
- 表示エリアの見出しは`Value Range Filter`とし、暫定Hostの
  `Analysis Viewer Histogram — ResultName`は表示しない
- X軸の軸線、値目盛り、目盛りラベルは表示しない。値範囲はLower／Upper、
  Slider、Tooltipで確認する
- Y軸の件数の意味と目盛りは維持する。ただし、左側の目盛りが見切れないように
  Y軸領域の幅とチャート左余白を確保する
- 右上のHistogramアイコンを表示し、押下で詳細Histogramダイアログを開く
- 詳細ダイアログでは、ビン範囲、カテゴリ別件数、構成比、合計を確認でき、
  Lower／Upperを編集できる。編集結果は通常行のSlider状態と同期する

### 17.6 カテゴリ別積み上げ順

モック版のHistogramは、1つのビンに複数の`defectClass`が存在する場合に、カテゴリ別の積み上げ棒として描画する。

カテゴリの順序は、データの取得順や出現順ではなく、バックエンドで次の規則により固定される。

1. `defectClass`の数値を昇順に並べる
2. `None`（未分類）を最後に置く
3. 色は`defectClass`番号に対応した固定色を使用する

フロントエンドでは、この順序の配列を各ビンで共通利用し、`flex-direction: column-reverse`により、**小さいクラス番号を棒の下側、大きいクラス番号を上側**へ積み上げる。未分類が存在する場合は最上部に積み上がる。

```text
棒の上側
┌──────────────┐
│ Unclassified  │  ← None（存在する場合）
│ Class 3       │
│ Class 2       │
│ Class 1       │
└──────────────┘
棒の下側
```

凡例も同じく、`Class 1`、`Class 2`、`Class 3`、`Unclassified`の順で表示される。あるビンに件数がないカテゴリは、そのビンのセグメントとしては描画されないが、カテゴリ全体の順序は維持される。

なお、カテゴリが1種類しか存在しない場合は積み上げ表示にならず、通常の単色棒として描画され、カテゴリ凡例も表示されない。

Analysis Viewer版では、この**カテゴリ順・積み上げ方向・色の安定性**を表示仕様として合わせる。チャートライブラリの積み上げ方式が異なる場合も、見た目の細部ではなく、この順序と意味を優先する。

### 17.7 IntegratedViewer版とのカテゴリ表示差分

IntegratedViewer版もカテゴリ別の積み上げHistogramを表示するが、モック版とはカテゴリ定義と表示方法が異なる。

| 観点 | モック版 | IntegratedViewer版 |
|---|---|---|
| 積み上げ単位 | `defectClass`ごとのセグメント | MUI X ChartsのカテゴリSeries |
| カテゴリ順 | 数値昇順、未分類は最後 | フロントエンド定義の`order`順 |
| 順序の定義 | バックエンドのソート | `useDefectHistogramCategories`の定義 |
| 未分類 | `Unclassified`として最後 | `Unclassified`は`order: 1` |
| Unknown | 通常の未分類扱い、またはデータ値依存 | `Unknown`（カテゴリ番号-1）が先頭 |
| 色 | defectClass番号に固定した色 | カテゴリ定義に固定したMUI向け色 |
| 凡例 | 色スウォッチ付き凡例を表示 | Seriesラベルおよび行下部のカテゴリ別件数を表示 |
| ツールチップ | ビン内のクラス件数・割合を表示 | 各カテゴリ件数と合計を表示 |
| 単一カテゴリ | 単色棒、凡例なし | 1 SeriesのHistogramとして表示 |

IntegratedViewer版のカテゴリSeriesは、次の定義順で生成される。

```text
Unknown
Unclassified
CAT1
CAT2
...
CAT10
```

バックエンドはカテゴリ番号の昇順で返すが、フロントエンドでカテゴリ定義の`order`順へ並べ替えてからChartへ渡す。そのため、モック版の「Class 1を下、Unclassifiedを上」という積み上げ順とは一致しない。MUI X Charts上の上下方向はSeries配列順とチャートライブラリの描画仕様に依存するため、Analysis Viewer版ではカテゴリ順だけでなく、実際の上下方向も表示確認時に確定する必要がある。

また、IntegratedViewer版のHistogram対象項目は、初期6項目より広い。Registry上では、`defectId`、`abnormality`、`width`、`height`、`gray`、`grayDiff`、`area`、`mFOVno`、`sFOVno`、`chipX`、`chipY`、`coordX`、`coordY`を数値Histogram対象としている。Analysis Viewer版で初期6項目へ限定する場合は、これもIntegratedViewer版との差分として明示する。

### 17.8 詳細Histogramダイアログ

要件説明資料およびIntegratedViewer版に存在するHistogram右上のアイコンは、
Analysis Viewer版でも継承する。これは通常行のHistogramを補助する詳細表示操作であり、
Histogram機能から削除しない。

詳細アイコンを押下すると、対象行のHistogram詳細ダイアログを開く。ダイアログでは、
通常表示より広い領域を使用して、次を確認できる。

- ビンの値範囲
- カテゴリ別件数
- ビン内のカテゴリ構成比
- ビン合計
- 現在のLower／Upper

Lower／Upperはダイアログ内で編集できる。編集結果は通常行のSliderおよび選択範囲へ
反映し、通常行で確定した範囲はダイアログへ反映する。詳細ダイアログは別のHistogram
集計条件を持たず、対象行の結果・範囲表示を拡張して表示する。

詳細ダイアログのLoading／Empty／Errorは対象行の状態と整合させる。対象行がEmptyまたは
Errorの場合、詳細チャートや範囲編集を有効化しない。

### 17.9 凡例とツールチップの対応方針

#### 凡例の位置

MUI X Chartsの凡例は、標準位置に固定されて変更できないものではない。Chartの設定で凡例の表示位置・方向を調整でき、必要に応じて標準凡例を非表示にして、Chart外へ独自凡例を配置することもできる。

したがって、モック版のようにHistogramの下部へカテゴリ凡例を置くことは、MUI基盤でも実現可能性がある。Analysis Viewer版では、チャート上部の標準凡例を非表示にし、`ValueRangeFilterItem`内の
Histogram下部へ凡例を配置する。これにより、確認画面で発生していた凡例の二重表示を
避ける。

IntegratedViewer版にあるHistogram下部のカテゴリ別総件数は、モック版の主表示にはないため、Analysis Viewer版では表示しない方針を基本とする。件数が必要な場合は、ツールチップで確認できるようにする。

#### ツールチップのカテゴリ構成比

MUI X Chartsの標準Tooltipだけで、モック版と同じ「カテゴリ件数＋ビン内構成比」を完全に表示できるとは限らない。しかし、IntegratedViewer版はすでに`itemContent`へ独自の`HistogramTooltip`を渡しているため、標準Tooltipを置き換えて表示内容を制御できる。

各カテゴリの件数を`category.counts[index]`、ビン合計を`result.counts[index]`として、次のように構成比を追加できる。

```text
対象範囲: 10 ～ 20
CAT1: 12 (60.0%)
CAT2: 8 (40.0%)
合計: 20
```

したがって、構成比率の表示はMUI基盤上の制約による許容差ではなく、カスタムTooltipで
対応する表示仕様である。Analysis Viewer版では、モック版に合わせてカテゴリ件数と構成比を
表示し、0件カテゴリは表示しない。IntegratedViewer版のカテゴリ別総件数表示は省略する。

カテゴリ構成比は、各ビンのカテゴリ件数をそのビンの合計件数で割って算出する。表示は原則小数第1位までとし、0.1%未満の値は`<0.1%`として表示する。Tooltipにはビンの値範囲、カテゴリ別件数、カテゴリ別構成比、ビン合計を表示する。カテゴリが存在しないビンのセグメントは描画せず、凡例のカテゴリ定義順は維持する。カテゴリが1種類しか存在しない場合は、積み上げを行わず単色棒として表示し、カテゴリ凡例を省略する。

ここでいうHistogram内のカテゴリ表示は、欠陥データの構成を示すための表示である。Categories Featureによるカテゴリ選択条件とは別機能であり、凡例を表示すること自体は共通条件や母集団を変更しない。

## 18. 絞り込み条件エリア内の機能依存関係

Histogram、Categories、Filtersは、いずれも同じ欠陥データを対象とするため、完全に独立した機能ではない。ただし、画面機能としての依存と、データ母集団を共有する依存は分けて整理する必要がある。

### 18.1 依存関係の全体像

```text
対象Resultの欠陥データ全体
        ↓
基準スナップショット
        ↓
共通条件モデル
├─ Categories条件
├─ 主Filters条件
└─ Value Range Filter条件
        ↓
共通の対象母集団
├─ Histogram
├─ Wafer Map
└─ Defect List
```

最終形では、Categoriesと主Filtersで共通の対象母集団を作り、Histogram・Wafer Map・Defect Listへ反映する。HistogramのValue Range条件は、Histogram行間では先行行の条件として連鎖し、最終的には他機能へ渡す共通条件へ拡張できる。

### 18.2 Filters未実装でもHistogramを成立させる境界

主Filtersの画面操作を未実装としても、Histogramを実装できるようにする。初期段階では、主Filters条件を空条件として扱う。

```text
基準スナップショット
  ↓ 主Filters条件 = 空
Histogramの基準母集団
  ↓ 先行Value Range条件
各Histogram行の母集団
```

この場合、FiltersFeatureのUIや条件入力は存在しなくてもよい。ただし、Histogram集計処理が「常に全件」と固定されるのではなく、空の主Filters条件を受け取れる共通条件モデルを経由する。

したがって、初期Histogram実装で必要なのはFiltersFeatureそのものではなく、次の接続境界である。

- 主Filters条件を空条件として表現できる型
- 基準スナップショットへ条件を適用する処理
- 将来、主Filters条件を追加してHistogramを再集計できる集計インターフェース

### 18.3 基準スナップショットとFiltersの関係

主Filtersは、基準スナップショットを再取得する機能ではなく、基準スナップショットから対象母集団を作る条件として扱う。

```text
対象Resultの欠陥データ全体
  └─ 基準スナップショット（固定）
       └─ 主Filters／Categoriesを適用
            └─ Histogramの基準母集団
```

主Filters変更時に再取得するのは、原則としてHistogram・Wafer Map・Defect Listの結果であり、基準スナップショット自体ではない。基準スナップショットの再取得は、対象Resultの切り替え、Analysis Viewerの開き直し、明示的なデータ再読み込みなどに限定する。

なお、バックエンドAPIがスナップショットをクライアントへ返さず、条件付きHistogramだけを返す構成では、Filters変更のたびにHistogram APIを再実行することになる。この場合でも、意味としては「母集団の再集計」であり、「基準スナップショットの更新」とは区別する。

### 18.4 初期6行の削除と新規行追加

モック版では、初期6行も通常のValue Range Filter行であり、全行削除の対象となる。全行削除後もValue Range Filterの親領域は残り、空の行一覧になる。

```text
初期表示
ValueRangeFilterList
├─ Row 1
├─ Row 2
└─ Row 6

REMOVE ALL
ValueRangeFilterList
└─ 空

ADD RANGE FILTER
ValueRangeFilterList
└─ 未設定のValueRangeFilterItem
```

全行削除後の新規行追加は、主Filtersの操作には依存しない。追加時に項目未設定の行だけを生成し、項目選択後にHistogramを集計するためである。

ただし、追加行のHistogramをバックエンドAPIで集計する場合は、API側が対象Resultの識別子と共通条件を受け取る必要がある。これはFiltersFeatureへの画面依存ではなく、共通データ取得・集計層への依存である。

```text
ADD RANGE FILTER
  └─ 空のValueRangeFilterItemを生成
       └─ 項目選択
            └─ 基準スナップショット
                 + 主Filters条件（初期は空）
                 + 先行Range条件
                      ↓
                   Histogram集計
```

### 18.5 依存関係の分類

| 対象 | 初期Histogram実装での扱い | 将来追加時の影響 |
|---|---|---|
| FiltersFeatureの画面UI | 実装しない | 条件入力・変更イベントを共通条件モデルへ接続 |
| 主Filters条件 | 空条件 | 条件変更時に共通母集団と各Histogramを再計算 |
| CategoriesFeatureの画面UI | 実装しない | カテゴリ条件を共通母集団へ追加 |
| 基準スナップショット | 対象Resultの欠陥データ全体 | Result変更・明示再読込時のみ再取得 |
| Value Range Filter | 初期6行＋行操作 | Histogram以外への条件出力を追加 |
| Wafer Map／Defect List | 実装しない | 共通条件モデルの適用先として接続 |

結論として、HistogramはFiltersFeatureのUI実装を待たずに着手できる。一方、**母集団を共通条件モデルで扱うデータ境界は、Histogramの初期実装時点から用意する必要がある**。また、初期6行の全削除・新規行追加もFiltersFeatureには直接依存しないが、対象Result、基準スナップショット、共通条件生成の仕組みには依存する。

## 19. IntegratedViewer版からの母集団設定方式の変更

### 19.1 既存方式

IntegratedViewer版では、DataGridのFilter OperatorがHistogramを開く入口であり、選択されたGrid Filter条件をHistogram Itemへ渡して母集団を設定する。

```text
DataGridのFilter Operator
  ↓
Grid Filter条件
  ↓
DefectHistogramItem
  ↓
Histogram母集団
```

この方式では、HistogramはDataGrid上の特定列・特定Filter操作と結び付いている。複数Histogramも、基本的には個別のFilter Itemを起点として管理される。

### 19.2 Analysis Viewer版の変更方針

Analysis Viewer版では、DataGridがHistogramの親ではない。Histogramは`FilterCondition`配下の`ValueRangeFilterList`に属し、母集団はAnalysis Viewer全体で共有可能な条件モデルから決定する。

```text
対象Resultの欠陥データ全体
  ↓
基準スナップショット
  ↓
共通条件モデル
├─ Categories条件
├─ 主Filters条件
└─ Value Range Filter条件
      ↓
Histogram／Wafer Map／Defect List
```

したがって、IntegratedViewer版の`GridFilterItem`を母集団設定の起点としてそのまま移植するのではなく、DataGrid Filter Operatorに依存していた条件入力を、Analysis Viewerの共通条件モデルへ置き換える。

### 19.3 再利用と再設計の切り分け

| 対象 | 方針 |
|---|---|
| Histogramの描画 | 既存実装を再利用候補とする |
| Loading／Empty／Error表示 | 既存実装を再利用候補とする |
| API通信・Abort・世代管理 | 既存パターンを参考にする |
| Histogramの項目選択 | ValueRangeFilterItem向けに再設計 |
| Slider状態 | ValueRangeFilterItemで管理 |
| 母集団の条件入力 | DataGrid Filter Operatorから共通条件モデルへ変更 |
| 複数行の連鎖 | ValueRangeFilterListで新設 |
| 条件の外部出力 | Wafer Map／Defect List連携を見越して設計 |

### 19.4 本スレッドでの検討手順

この変更は実装詳細より先に、以下の順番で要件・方針を整理する。

1. IntegratedViewer版がDataGrid Filter Operatorからどの条件を受け取っているか確認する
2. Analysis Viewer版で必要な条件を、主Filters・Categories・Value Range条件に分類する
3. 対象Result全体、共通条件適用後の母集団、先行Range適用後の母集団を区別する
4. Histogram単独で保持する状態と、画面共通で共有する状態を分ける
5. 初期Histogram実装で扱う空条件の範囲を決める
6. 将来Filters／Categories／Wafer Map／Defect Listを接続する条件モデルの境界を決める
7. その後に、API集計とDuckDB WASM集計を差し替え可能にするインターフェースを具体化する

この順序により、DataGrid依存を単純に別の画面依存へ置き換えるのではなく、母集団と条件の責務を先に整理してからコンポーネント構成・API・集計方式へ進める。

## 20. 詳細設計で詰める論点

### 16.1 責務と状態の境界

- `ValueRangeFilterList`が保持する行配列の型
- `ValueRangeFilterItem`が保持する範囲状態と、親が保持する状態の分担
- Histogramの取得状態を行単位で持つか、集約して持つか
- 表示順と条件適用順を同一の`order`で管理するか
- 行IDを項目名と分離して、項目変更後も安定して扱うか

### 16.2 スナップショットと集計

- 全件スナップショットの取得タイミング
- スナップショットの保持場所とデータ形式
- 各行のHistogramをフロントエンドで集計するか、バックエンドへ問い合わせるか
- 項目変更時に再利用できる集計結果の範囲
- 大量データ時のメモリ量、応答時間、キャンセル制御

### 16.3 連鎖ルール

- 行自身の範囲を自分のHistogram集計へ含めないことの明示
- 先行行の範囲条件をどの形式で合成するか
- 範囲変更、項目変更、削除、並べ替え時に再集計する行
- 無効な範囲、空集合、同一項目の重複指定の扱い
- 行追加時に新しい行の初期範囲をどのように決めるか

### 16.4 操作と表示

- 初期6行の項目定義
- 項目選択肢と同一項目の複数選択可否
- 行削除後に残る最小行数
- `REMOVE ALL`後の空状態
- `RESET ALL RANGES`の対象と初期範囲の定義
- 並べ替え操作中のLoading表示と再集計タイミング

### 16.5 条件モデルと将来連携

- HistogramのRange条件を共通条件モデルへ変換する形式
- Categories／主FiltersとのAND・OR合成規則
- Wafer Map／Defect Listへ渡す条件の責務
- Atomへ公開する状態と、Histogram内部に閉じる状態
- IntegratedViewer暫定Hostと正式AnalysisViewer Hostの接続境界

### 16.6 エラー・性能・整合性

- 行単位の取得失敗時に他行を表示し続けるか
- 古い応答が新しい行状態を上書きしないための世代管理

### 16.7 表示・詳細操作

- 見出しを`Value Range Filter`へ統一し、暫定Host固有のResultName付きタイトルを表示しない
- X軸の軸線・目盛り・ラベルを非表示にする
- Y軸の件数目盛りを維持し、目盛りが見切れない表示領域を確保する
- Histogram右上の詳細アイコンを継承し、詳細Histogramダイアログを開く
- 詳細ダイアログでビン範囲、カテゴリ別件数・構成比、合計を確認できるようにする
- 詳細ダイアログでLower／Upperを編集し、通常行のSliderと同期する
- 通常表示と詳細ダイアログで、Loading／Empty／Errorの状態を整合させる
- 行削除・並べ替え中に完了した応答の破棄条件
- スナップショット更新中の操作を許可するか
- 全行再集計と差分再集計の使い分け

## 21. スナップショットと条件適用範囲の整理

### 17.1 基準スナップショット

基準スナップショットは、Analysis Viewerを開いた対象Resultに含まれる欠陥データ全体とする。

基準スナップショットは、Histogram行の追加・削除・並べ替え・Slider変更では再取得しない。対象Resultの変更、欠陥データの再取得、Analysis Viewerの再初期化時に作り直す。

### 17.2 Categories／主Filtersの適用

モック版のフル仕様では、基準スナップショットへCategories／主Filtersを適用して対象母集団を作り、その結果を結果一覧、Wafer Map、Histogramに共通適用する。

```text
基準スナップショット
  ↓ Categories／主Filters
共通の対象母集団
  ├─ 結果一覧
  ├─ Wafer Map
  └─ Histogram
```

初期Histogram実装ではCategories／主Filtersを未導入とするが、後からこの共通母集団を追加できるよう、Histogramの集計処理を画面固有の条件形式へ直接依存させない。

### 17.3 Slider条件の適用単位

Sliderは、`ValueRangeFilterItem` 1行に属する範囲条件である。`ValueRangeFilterList`全体で1つのSlider条件を持つのではない。

```text
ValueRangeFilterList
├─ ValueRangeFilterItem 1
│  └─ Slider条件 1
├─ ValueRangeFilterItem 2
│  └─ Slider条件 2
└─ ...
```

Histogramについては、各行が自分より前の`ValueRangeFilterItem`のSlider条件を適用した母集団で集計する。自分自身のSlider条件は、その行の表示Histogramの母集団には適用せず、後続行へ引き継ぐ。

モック版のフル仕様では、結果一覧やWafer Mapへ条件を反映する際に、主Filters等とValue Range Filterの条件を合成する。一方、初期実装ではSlider条件の適用先をHistogram連鎖に限定し、一覧・Wafer Mapへの反映は後続段階で扱う。

### 17.4 集計手段の差し替え

初期実装の集計手段をバックエンドAPIにする場合でも、画面や行管理が集計方式へ直接依存しないようにする。

```text
ValueRangeFilterItemの条件
        ↓
Histogram集計インターフェース
   ├─ 現行：バックエンドAPI
   └─ 将来：DuckDB WASM
        ↓
Histogram表示用の共通結果
```

これにより、同じ基準スナップショットと条件モデルを利用したまま、バックエンド集計からDuckDB WASMによるクライアント集計へ差し替えられる構成を目指す。

## 22. 方針レベルで残る主要論点

現時点で、Analysis Viewer版Histogramの大枠を決めるために、次の論点が残っている。

### 22.1 優先度A：実装方式へ大きく影響する論点

- 基準スナップショットをFrontendへ実データとして保持するか、Backend側に保持して条件付き集計APIを利用するか
- Histogramの集計をBackend APIから開始するか、DuckDB WASMを前提にデータ形式・インターフェースを先に定義するか
- 初期Histogramの範囲条件を、フロントエンドのローカル集計で連鎖させるか、行ごとにBackendへ問い合わせるか
- Histogramの条件状態をJotai等の画面共通Atomへ公開する範囲
- 対象Resultの識別子、再読み込み、スナップショットの有効期間

### 22.2 優先度B：操作仕様へ影響する論点

- 初期6行の項目重複を許可するか
- 追加行を未設定で作成する場合の表示と、項目選択前に許可する操作
- 全行削除後に空状態を許可するか、最低1行を残すか
- 行並べ替え時に、表示順と条件適用順を常に同一とするか
- 行削除・項目変更・並べ替え時に再集計する範囲
- Sliderの範囲境界、包含条件、丸め、空集合時の扱い

### 22.3 優先度C：共通条件と将来連携に影響する論点

- Categories、主Filters、Value Range条件の合成規則（AND／OR）
- Value Range条件をWafer Map・Defect Listへ渡す時点と、全行条件の扱い
- Histogramのカテゴリ表示と、CategoriesFeatureの選択条件の関係
- FiltersFeature未実装時に、空条件をどの層で生成するか
- Atom連携を初期実装から行うか、外部出力用の境界だけ先に用意するか

### 22.4 優先度D：表示・運用上の論点

- モック版に合わせる表示項目と、MUI／チャート基盤差として許容する項目
- カテゴリ凡例の配置、カテゴリ構成比のTooltip表示
- Loading／Empty／Errorを行単位で表示するか、全体状態として表示するか
- 大量データ時の応答時間、メモリ量、同時再集計数の上限
- IntegratedViewer暫定Hostで確認する範囲と、正式AnalysisViewerとの差分管理

検討は、まず優先度Aの「データ保持・集計方式・条件状態の境界」を確定し、その後に優先度Bの操作仕様、優先度Cの他Feature連携、優先度Dの表示・性能詳細へ進める。

## 23. 追加確認による論点の絞り込み

### 23.1 DuckDB WASMを前提にしたIntegratedViewer版の引き継ぎ

IntegratedViewer版には、画面コンポーネントから集計実装を分離する`DefectHistogramProvider`と、Backend実装である`BackendDefectHistogramProvider`がある。これは、将来別の集計実装へ差し替えるための境界として再利用できる。

ただし、確認した現行実装にはDuckDB WASMによるProviderや、全欠陥データをFrontendへ保持するスナップショット実装までは存在しない。したがって、Analysis Viewer版で新たに詰めるべき事項は次のとおりである。

- Backend ProviderとDuckDB WASM Providerが共通に受け取るデータ形式
- スナップショットを取得・保持・破棄する責務
- Histogram条件をローカル集計へ変換するクエリ境界
- 大量データ時に全件をFrontendへ送るか、DuckDB用データを別途取得するか

方針としては、既存Provider境界を引き継ぎ、Analysis Viewerの行管理や表示コンポーネントから集計方式を隠蔽する。DuckDB WASMの導入が確定している場合、Backend API専用のレスポンス形式ではなく、両方式で利用できるスナップショット／集計入力形式を先に定義する。

### 23.2 「Histogram連鎖」と集計方式

Histogram連鎖とは、複数Histogram行の連鎖である。各行は、自分より前の行のSlider条件を適用した母集団で集計する。

#### 行ごとにBackendへ問い合わせる方式

```text
Row 1 → BackendへHistogram問い合わせ
Row 2 → Row 1条件付きでBackendへ問い合わせ
Row 3 → Row 1・2条件付きでBackendへ問い合わせ
```

モック版とIntegratedViewer版に近い方式で、既存API・DB集計を再利用しやすい。一方、Slider変更や並べ替えで複数行の再問い合わせが発生し、1000万件規模では通信回数・DB集計時間が課題になる。

#### Frontend／DuckDB WASMで集計する方式

```text
初回：基準スナップショットを取得
Frontend／DuckDB WASM
├─ Row 1を集計
├─ Row 1条件でRow 2を集計
└─ Row 1・2条件でRow 3を集計
```

Slider変更時に通信せず再集計できる可能性があるが、1000万件のデータ転送・ブラウザメモリ・WASM初期化時間を考慮する必要がある。

したがって、現時点で決めるべきなのは「FrontendかBackendか」の二択ではなく、**行管理が共通のHistogram集計インターフェースを呼び、Backend ProviderとDuckDB WASM Providerを差し替えられるようにすること**である。具体的なProvider選択は、1000万件を想定したデータ転送量・初回表示時間・Slider再集計時間を測定して決める。

### 23.3 Histogram状態の定義

「Histogram状態をAtomへ公開するか」は、まず状態の定義を確定してから判断する。

```text
HistogramListState
├─ rows
│  ├─ rowId
│  ├─ field
│  ├─ selectedRange
│  ├─ histogramResult
│  └─ status
├─ order
├─ baseSnapshotId
└─ conditionVersion
```

ここでの状態は、項目・Slider範囲・集計結果・Loading／Error／Empty・行順・条件世代などを指す。Atomへ公開する対象は、Wafer Map・Defect List・他Featureが参照する状態に限定し、Chart内部の描画用一時状態はHistogramFeature内に閉じる。

IntegratedViewer版では、Histogram Item一覧をJotai Atomで管理しているため、この状態管理パターンは引き継ぐ。ただし、Analysis Viewer版では行順と共通条件への出力を追加する。

### 23.4 Result識別子とスナップショット有効期間

Result識別子は、どの欠陥データを対象にするかを一意に決める入力である。モック版では`device`、`name`、`path`等でデータソースを解決し、IntegratedViewer版のHistogram APIでは`resultName`が対象Resultの識別に使われる。

Analysis Viewer版では、モック版を踏襲し、画面起動時に渡された`device`・`name`・`path`の組み合わせを対象Resultの識別情報として扱う。この識別情報をスナップショットとHistogram要求のキーに含める。別Resultへ切り替わった場合、識別情報が変わるため、旧スナップショットと旧行の結果を破棄する。

初期方針の有効期間は、**1つのAnalysis Viewerインスタンスが開いている間**とする。追加で考えられる期間は、同じResultを複数タブで共有するキャッシュ期間、明示的な再読込まで、一定時間のTTLなどだが、データ更新時の整合性と管理コストが増えるため、初期実装では採用しない。

### 23.5 モック版で確定できる操作仕様

確認したモック版では、以下のとおりである。

- 初期6行を含め、同一項目の重複選択を禁止する処理はない
- `REMOVE ALL`で初期6行を含む全Range行を削除できる
- 全削除後はValue Range Filterの親領域が残り、行一覧は空になる
- `ADD RANGE FILTER`で追加された行は、モック版では項目リストの先頭（`Defect ID`）が選択され、Histogram APIが実行される
- Analysis Viewer版では、非数値項目を除外し、追加行は未設定としてHistogram APIを実行しない方針とする
- 行の表示順と条件適用順は同一である
- Slider条件は`>= lower`かつ`<= upper`で、上下境界を含む
- 全範囲のままのSliderは条件として送信しない
- Slider値はデータ範囲を基にしたstepへ丸められ、下限が上限を超えないよう制御される

### 23.6 モック版の条件適用範囲

モック版では、主Filters適用後の条件を次のように利用する。

```text
主Filters
  ├─ Histogram Row 1の基準条件
  ├─ Wafer Map
  └─ Defect List

Value Range条件を全行合成
  ├─ Wafer Map
  └─ Defect List
```

各Histogram行は、主Filtersに自分より前のRange条件だけを追加する。自分自身のRange条件は自分のHistogramには含めない。主FiltersとRange条件の合成は、モック版では条件配列として連結され、通常はANDとしてSQL化される。

なお、モック版の「CategoriesFeature」に相当する独立UIの条件適用は、今回確認したRange／主Filters処理とは別に整理する必要がある。Histogram内のカテゴリ表示はIntegratedViewer版のカテゴリ定義・ユーザ定義を引き継ぎ、カテゴリを選択条件として追加する機能とは分けて扱う。

### 23.7 空の主Filters条件とAtom連携

「空の主Filters条件をどの層で生成するか」とは、FiltersFeatureが未実装の期間に、Histogramへ「条件なし」をどう渡すかという意味である。初期方針は、共通条件モデルの`mainFilters: []`をFilterCondition層または共通Query層で生成し、Histogramは常に条件モデルを受け取る構造とする。

Atom連携は、初期実装から行う。対象は、Histogram内部の描画状態すべてではなく、将来のWafer Map・Defect List連携に必要な共通条件と、Result／スナップショット識別情報である。

### 23.8 表示・エラー・性能・暫定Hostの整理

- 表示差異、凡例、Tooltipは、前節の表示差分整理に含まれる。別の論点ではなく、その詳細項目である。
- 行単位のLoading／Empty／Errorは、各行の集計状態と利用者向けメッセージを設計する論点である。IntegratedViewer版の`loading`、`success`、`error`、Empty表示を基本にし、モック版のLoading文言・No matching values表示との差分を確認する。
- 1000万件対応は具体的な性能予測値を今決めるという意味ではない。初回スナップショット取得時間、Frontend転送量、WASM初期化時間、1行／複数行再集計時間、メモリ上限などの測定項目と受入目標を定義する論点である。
- IntegratedViewer暫定Hostとは、Analysis Viewer正式画面が未完成の期間に、既存IntegratedViewerの一領域へAnalysis Viewer版Histogram Featureを仮配置して画面操作を確認する場所を指す。確認範囲は、ValueRangeFilterListの行追加・削除・並べ替え、Histogram表示、Slider連鎖、Loading／Error／Empty、将来のAtom出力であり、IntegratedViewer本来のDataGrid Filter Operator仕様を再現することではない。

### 23.9 同一項目を重複選択した場合

モック版では、Value Range Filter行の項目選択肢から、既に使用中の項目を除外したり、重複選択をエラーにしたりする処理は確認できない。

同一項目を複数行で選択した場合の動作は、行順と各行の範囲条件に従う。

```text
Row 1: Abnormality
Row 2: Abnormality
```

- Row 1のSliderが全範囲なら、Row 1とRow 2は同じ基準母集団のHistogramになる
- Row 1を`10～20`に絞ると、Row 2は`Abnormality >= 10 AND Abnormality <= 20`の母集団で再集計される
- Row 2自身のSlider条件はRow 2のHistogramには含まれず、Row 3以降へ引き継がれる
- 結果一覧・Wafer Mapへ適用する場合は、各行のRange条件が条件配列へ追加され、同一項目の複数RangeはAND条件として作用する

したがって、重複選択は「同じ分布を表示するだけ」に限定されず、先行行のRangeを後続行が段階的に確認する用途にもなる。Analysis Viewer版で重複を禁止するかどうかは、新たな操作制約を設けるかの判断になるため、モック版踏襲を基本方針とし、禁止する場合は意図的な差分として記録する。

### 23.10 暫定Hostで確認できる範囲

IntegratedViewer暫定Hostでは、実際のAnalysis Viewer正式Layoutがなくても、HistogramFeatureの画面内挙動を確認できる。

```text
確認できるもの
├─ 初期6行の表示
├─ 追加行の未設定表示
├─ 項目選択後のHistogram表示
├─ 同一項目の重複選択
├─ 行追加・削除・全削除
├─ 並べ替えと先行条件の連鎖
├─ Sliderの境界・リセット
├─ カテゴリ積み上げ・凡例・Tooltip
└─ Loading／Empty／Error
```

一方、次の事項は暫定Hostだけでは正式確認できない。

- Result一覧からAnalysis Viewerを開く導線
- 正式Layout内のPanel配置・画面サイズ・レスポンシブ挙動
- Wafer Map／Defect Listとの実際の画面間連携
- 対象Result切り替え時のスナップショット破棄・再取得
- 1000万件規模の転送量・メモリ・集計性能

したがって、「データの性質以外は一通り確認できる」は概ね正しいが、正式Layout・画面遷移・他Feature連携・大規模データ性能は別途確認が必要である。

### 23.11 共通集計インターフェースの追加検討境界

IntegratedViewer版のProvider境界は引き継ぐ。ただし、Analysis Viewer版では、単一Histogramの取得方式だけでなく、Value Range Filter特有の条件連鎖を表現できる必要がある。

```text
ValueRangeFilterList
  ↓ 順序付きRange条件
共通HistogramQuery
├─ baseCondition（Categories／主Filters）
├─ precedingRanges（先行行条件）
├─ field
├─ resultIdentity
└─ snapshotContext
        ↓
HistogramProvider
├─ Backend
└─ DuckDB WASM
```

ここでの追加設計ポイントは、以下である。

- 単一のGrid Filter条件ではなく、主条件と順序付きRange条件を入力できること
- 同じ条件モデルをBackendとDuckDB WASMの両方で解釈できること
- Histogramだけでなく、将来Wafer Map／Defect Listへ出力できること
- スナップショットの有無をProviderの実装詳細に閉じ込めること

つまり、既存IntegratedViewer版の方式を捨てるのではなく、**既存Provider境界を土台に、FilterConditionPanel由来の共通条件とValue Range Filterの順序性を追加する**ことが、今回の確定方針となる。対象Resultの識別にはモック版の`device`・`name`・`path`を踏襲する。

## 20. 開発単位の4分割と相対規模

機能の依存関係と作業量を把握しやすくするため、開発を次の4単位に分ける。

| 区分 | 主な開発内容 | Histogram比の規模感 |
|---|---|---:|
| ① Histogram | Value Range Filter、初期6行、追加・削除・並べ替え、Slider、複数行連鎖、Provider、スナップショット、DuckDB WASM対応境界 | 1.0 |
| ② Categories | カテゴリ一覧、選択・解除、カテゴリ定義・色・順序、Histogram内カテゴリ表示との接続、共通条件への変換 | 0.3〜0.5 |
| ③ Filters | 条件行、項目・演算子・値入力、AND／OR、入力検証、適用・リセット、未適用状態、共通条件モデル化 | 0.8〜1.2 |
| ④ 各種連携 | 共通条件のAtom公開、Histogram再集計、Defect List再取得、Wafer Map再取得、条件変更時の同期、Loading／Error整合 | 0.8〜1.3 |

```text
Histogram : Categories : Filters : 各種連携
   1.0     :   0.3〜0.5 : 0.8〜1.2 : 0.8〜1.3
```

全体の規模感は、Histogramを1.0とした場合に約2.9〜4.0と見積もる。この値は厳密な工数ではなく、機能間の相対的な複雑度を示す目安である。

### 20.1 各開発単位の責務

- **Histogram**：絞り込み条件エリア内で、Value Range Filterと複数Histogramの連鎖を成立させる
- **Categories**：カテゴリを表示・選択し、共通条件へ変換できる状態を持つ
- **Filters**：主条件を入力・検証・管理する。欠陥一覧やWafer Mapへの実反映はこの段階では必須としない
- **各種連携**：Categories・Filters・Value Range条件を共通条件として、Histogram・Defect List・Wafer Mapへ反映する

### 20.2 開発順序

```text
① Histogram
  ↓
② Categories
  ↓
③ Filters
  ↓
④ 各種連携
```

Filtersの条件モデルやAtomの境界は、各種連携を見越して先に設計する。ただし、実際のDefect List・Wafer Mapへの条件反映は、④の連携段階で実装する。
