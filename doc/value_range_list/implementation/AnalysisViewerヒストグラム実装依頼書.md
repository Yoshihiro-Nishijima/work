# Analysis Viewer ヒストグラム機能 実装依頼書

## 1. 依頼の目的

絞り込み条件エリアのHistogram機能を、既存IntegratedViewerのHistogram機能を
参考にしつつ、Analysis Viewer用の独立Featureとして実装する。

今回の実装対象は、**Histogram単体を実装し、IntegratedViewer上の暫定Hostで
動作確認できる状態にすること**である。Categories、Filters、Wafer Map、
Defect Listとの実連携は今回の対象外とする。

実装は4単位に分け、各単位の完了後に検証結果と次工程への引き継ぎを残す。

## 2. 前提資料

以下を実装の前提資料とする。

- `PROJECT_ARCHITECTURE.md`
- `AI_IMPLEMENTATION_RULES.md`
- `AnalysisViewerヒストグラム詳細設計書.md`
- `Analysis Viewer 各種連携 共通条件統合・変換 詳細設計書（ドラフト）.md`
- `implementation/01_AnalysisViewerヒストグラム実装設計_共通条件接続・Domain.md`
- `implementation/02_AnalysisViewerヒストグラム実装設計_Backend_Snapshot・API.md`
- `implementation/03_AnalysisViewerヒストグラム実装設計_Frontend_State・Provider・Hook.md`
- `implementation/04_AnalysisViewerヒストグラム実装設計_UI・暫定Host・結合検証.md`
- 既存Frontend／Backendソース
- IntegratedViewer版Histogramソース
- Histogramモック版ソース

`AnalysisViewerヒストグラム詳細設計書.md`をHistogram全体の正式な設計基準とする。
共通条件の正本は共通条件設計書とし、Histogram側で
`DefectFilterConditionSet`を再定義・複製保存しない。

各単位では、対応する分割設計書を主資料とし、全体設計書と共通条件設計書を
矛盾確認に使用する。

## 3. 実装前に必ず実施すること

いきなり実装を開始せず、対象単位ごとに以下を実施して報告する。

1. 既存Frontend／Backendの関連実装を調査する
2. 設計書の責務・配置・API契約と実際のコード構成を照合する
3. 追加・変更・変更禁止ファイルを整理する
4. 前提単位の公開契約と、今回単位の依存関係を確認する
5. Backend／Frontendの実装順序と検証方法を提示する
6. 設計との差異、未確認事項、設計変更が必要な事項を提示する

設計書や既存実装と矛盾する事項が見つかった場合は、勝手に仕様変更しない。
次の形式で、論点・影響・推奨案・確認が必要な事項を提示してから停止する。

```text
論点：
既存実装／設計との差異：
影響範囲：
推奨案：
確認が必要か：
```

設計上の判断が不要なファイル配置や既存規約への適合は、調査後に実装者が決定してよい。

## 4. 実装上の共通ルール

- 既存IntegratedViewer HistogramのAPI、Atom、Hook、Componentを無断変更しない
- 既存API、DataGrid、Result／Defect ORM、既存画面の挙動を変更しない
- 既存`defect-range-histogram`は参考にするが、正式機能としてそのまま接続しない
- Backend HTTP境界は`webapp/routers/api`へ配置する
- Histogram固有のBackend処理は`mbmmi/histogram`を中心に配置する
- `webapp/services`を独自に新設しない
- 既存`mbmmi/result`のORM、ResultPath、DB接続、共通Filter処理を再利用する
- SQL／DB依存処理とHistogram計算処理を分離する
- FrontendはFeature First、Fat Hook／Thin Component、Jotaiの方針に従う
- HTTP通信は既存の`lib/ky.ts`を利用する
- ComponentからAPI、Provider、Atomを直接利用しない
- Listインスタンス単位の状態を管理し、共通条件を子Featureへ複製保存しない
- `defectClass`などBackend固有表現を共通公開Modelへ漏らさない
- 型安全性を維持し、不要な`any`や型キャストを追加しない
- Abort、古いResponse、Emptyを通常Errorとして扱わない
- エラーを握りつぶさず、既存方式でログと画面状態へ変換する
- 実装と同時に対象単位のテストを追加する
- 要件・API契約・既存動作を独断で変更しない

## 5. 実装順序と単位

実装順序は次のとおりとする。

1. 共通条件接続・Domain
2. Backend Snapshot・Job・API
3. Frontend State・Provider・Hook
4. UI・暫定Host・結合検証

後続単位は、前単位の完了報告兼引き継ぎ書を確認してから開始する。
前単位で設計変更が発生した場合は、後続単位の開始前に影響を確認する。

## 6. 単位1：共通条件接続・Domain

### 実装範囲

- Histogramの共通条件接続契約
- `resultName`を使用するResult参照
- `SnapshotReference`
- `NumericRange`
- `SliderCondition`
- `ValueRangeFilterItemModel`
- `ValueRangeFilterListModel`
- `DefectHistogramQuery`
- `DefectHistogramResult`
- 行状態型
- `getPriorSliderConditions`
- `buildDefectHistogramQuery`
- `getRecalculationStartIndex`
- 全範囲判定、Inclusive条件、未設定／Empty行の除外
- 純粋関数の単体テスト

### 実装しない範囲

- Snapshot／Job／HTTP API
- React Component
- Provider呼び出し
- Categories／FiltersのUI・内部実装
- `defectClass`へのBackend固有変換

### 完了条件

- 自行のSlider条件が自行Queryへ含まれない
- 先行行の有効なSlider条件が行順に抽出される
- 全範囲、未設定行、Empty行が条件生成から除外される
- Error行の最後に確定された条件が維持される
- 行操作ごとの再集計開始位置が正しい
- 純粋関数に副作用がない

## 7. 単位2：Backend Snapshot・Job・API

### 実装範囲

- Histogram Snapshot管理
- Snapshot共有、識別、TTL
- Snapshot Job／Registry
- Snapshot準備、Progress、Snapshot ID取得、Cancel API
- Snapshotを参照するHistogram Query API
- HTTP DTOと内部Queryの変換
- 既存Histogram計算処理との接続
- Backendログ
- Backend Unit Test

### API契約

```text
POST /api/analysis-viewer/histogram-snapshots
GET  /api/analysis-viewer/histogram-snapshots/{jobId}/progress
GET  /api/analysis-viewer/histogram-snapshots/jobs/{jobId}/snapshot
POST /api/analysis-viewer/histogram-snapshots/{jobId}/cancel
POST /api/analysis-viewer/histogram-snapshots/{snapshotId}/histogram
```

### 実装時確認事項

- 実DBのスキーマ、代表データ、NULL／NaN／Infinityの発生状況
- `resultName`の既存取得元、BackendのResultPath解決、Resultルート配下確認
- 既存ORM、ResultPath、DB接続、共通Filter処理との接続可否
- 既存Dataset Jobの状態・進捗・Cancel規約との整合
- Snapshotの物理保存・Index・Cleanupが既存構成と矛盾しないか

### 完了条件

- 既存IntegratedViewer APIが無変更である
- Snapshot準備からHistogram Queryまで単独検証できる
- 空結果、NULL／NaN／Infinity除外、未知`defectClass`を検証できる
- APIエラー、404／409／4xx／5xxを規定どおり返す
- Backend pytestが通過する

## 8. 単位3：Frontend State・Provider・Hook

### 実装範囲

- List専用Jotai Store
- `DefectHistogramProvider`
- `BackendDefectHistogramProvider`
- `DefectHistogramQueryService`
- `useValueRangeFilterList`
- Snapshot準備状態と行状態の変換
- debounce、Abort、generation、古いResponse破棄
- Snapshot 404時の再準備1回制御
- Frontend Unit Test

### 実装時確認事項

- 既存Frontend Feature配置、Jotai Store、Hook、Provider規約との整合
- 既存`lib/ky.ts`のHTTPエラー形式とAbort形式
- Cacheと通信競合の扱い
- `conditionVersion`変更時の全行再集計
- `numericValueCount === 0`によるEmpty判定

### 完了条件

- 初期6行がAbnormality、Size X、Size Y、Gray、Gray Diff、Areaの順で選択済みとなり、
  Snapshot準備完了後に各Histogramが取得される
- 追加行だけが項目未選択の`unconfigured`状態で生成され、項目選択前にQueryされない
- 項目変更、削除、並べ替え、全削除、Rangeリセットが動作する
- Slider変更で後続行だけが再集計される
- 複数Itemが独立して動作する
- Abortと古いResponseが状態へ反映されない
- Loading／Empty／Error状態が正しく変換される
- ready時は`numericValueCount`をHistogram左上に`value(s).`付きで表示する
- 見出しは`Value Range Filter`とし、暫定Host由来のResultName付きタイトルを表示しない
- X軸の軸線・値目盛り・ラベルは非表示にする。値範囲の確認はLower／Upper、Slider、Tooltipによる
- Y軸の件数目盛りは維持し、左側が見切れないようY軸領域の幅とチャート左余白を確保する
- Empty時は`No matching values.`相当だけを表示し、Histogram・件数・Sliderを隠す
- カテゴリ凡例はHistogram下部だけに表示し、Chart標準の上部凡例を表示しない
- Tooltipはビン範囲・ビン合計の後に、0件ではないカテゴリの件数・構成比を表示する。
  構成比はカテゴリ件数÷ビン合計×100とし、0.1%未満は`<0.1%`、それ以外は小数第1位まで表示する
- Lower／Upper数値表示は既存Frontendの方式を維持する
- `Size X`／`Size Y`は`nm`、`Area`は`px²`をLower／Upper、Tooltipのビン範囲、詳細ダイアログの
  数値範囲へ表示する。`Abnormality`、`Gray`、`Gray Diff`には単位を付けない
- 項目変更時に単位表示が切り替わること。表示単位による数値変換やQuery条件変更を行わないこと
- 座標など現行の選択対象外の数値フィールドへ、根拠のない単位を追加しない
- `dataMin === dataMax`（Model上で`dataRange.lower === dataRange.upper`）でも実データ値を保持し、
  Slider内部の仮想上限をModelやQueryへ漏らさない
- 軸タイトルは追加しない。X軸の線・目盛り・ラベルは隠し、Y軸の件数目盛りを表示する
- Histogram右上の詳細アイコンを表示し、押下で詳細Histogramダイアログを開く
- 詳細ダイアログでは対象行の取得済みHistogram結果を拡張表示し、ビン範囲・カテゴリ別件数・
  構成比・合計を確認できるようにする。ダイアログ専用のHistogram集計は行わない
- 詳細ダイアログ内でLower／Upperを編集でき、通常行のSlider状態と双方向同期する
- 詳細ダイアログのLoading／Empty／Errorは対象行と同期し、Empty／Errorでは詳細Chartと
  範囲編集を有効にしない
- Vitest、型チェック、Lintが通過する

## 9. 単位4：UI・暫定Host・結合検証

### 実装範囲

- `ValueRangeFilterList`
- `ValueRangeFilterItem`
- `DefectHistogramItem`
- `RangeSlider`
- Loading／Empty／Error／未設定表示
- IntegratedViewer暫定Host
- Component Test
- 結合・手動確認

### 実装時確認事項

- IntegratedViewer親Layoutとの接続
- Allotment vertical、`height`／`min-height`／`overflow`の成立性
- Chart初期基準値（幅320px、高さ280px、切替幅640px）の可読性・操作性
- 画面確認で確定したHistogram表示仕様との整合：
  `numericValueCount`による左上件数、Empty表示、凡例位置、Tooltip構成比、
  `dataMin === dataMax`のSlider内部仮想上限、軸タイトルを追加しないこと
- 既存IntegratedViewer機能への非影響
- 初期`filterConditions: []`と`categoryConditions: null`の接続可否
- `categoryConditions: []`が該当カテゴリなし（0件）として維持されること

### 完了条件

- IntegratedViewer上で手動確認できる
- 初期6項目の選択済み表示とHistogram取得、追加未設定行、追加・削除・全削除、
  並べ替えを確認できる
- Slider連鎖を確認できる
- Snapshot準備中／失敗、Empty、行Errorを確認できる
- 既存IntegratedViewerの既存機能が維持される
- Frontend／Backendの対象テスト、型チェック、Lint、Buildが通過する

## 10. 全体テスト・検証

実装完了時に、少なくとも以下を実施する。

- Backend Unit Test
- Frontend Unit Test
- 型チェック
- Lint／Formatterチェック
- Frontend Build
- 必要なBackend Build／起動確認
- API疎通確認
- IntegratedViewer暫定Hostの手動確認
- 既存機能への影響確認

次のケースを正常系だけでなく検証する。

- 空結果
- NULL／NaN／Infinityの除外
- 未知`defectClass`の`Unknown(-1)`正規化
- Filter／Category条件の空条件
- APIエラー
- 複数Itemの独立性
- Cacheと通信競合
- 古いResponseの破棄
- Loading／Empty／Error表示
- Snapshot 404後の再準備1回

## 11. 設計変更の扱い

実装中に設計変更が必要になった場合、変更を先に実施しない。
以下を報告し、確認を得る。

- 変更対象の設計項目
- 既存実装との不一致
- 変更しない場合の問題
- 変更による影響範囲
- 推奨する変更案
- 影響を受ける後続単位
- 必要な設計書の更新箇所

ただし、設計に反しないファイル配置、既存規約に合わせたimport整理、
テストFixtureの具体化など、実装詳細の選択は報告へ記録したうえで実施してよい。

## 12. 完了報告兼引き継ぎ書

各単位の完了時、完了報告と次工程への引き継ぎを同じ形式で作成する。

```md
# Histogram実装 単位N 完了報告・引き継ぎ

## 1. 実装結果
- 実装した内容：
- 実装しなかった内容：
- 設計から変更した内容：

## 2. 変更ファイル
| 区分 | パス | 内容 |
|---|---|---|
| 追加／変更 | `path/to/file` | 概要 |

## 3. 公開契約
- 型：
- 関数：
- API／Endpoint：
- Hook／Component Props：
- エラー形式：

## 4. 検証結果
- 実行コマンド：
- 成否：
- 失敗時の内容：
- 手動確認内容：

## 5. 次工程への引き継ぎ
- 利用すべき型・API：
- 初期化条件：
- 依存する状態：
- 変更禁止の既存機能：
- 注意点：

## 6. 既知の制約・未解決事項
- なし、または具体的に記載
```

## 13. 引き継ぎ記載ルール

- 完了・未完了・対象外を明確に分ける
- 変更ファイルは実際のリポジトリパスで記載する
- 公開契約は型名、関数名、Endpoint名、Props名を省略しない
- テストは実行コマンド、対象、結果を記載する
- 手動確認は画面、操作、期待結果、実結果を記載する
- 設計変更は理由、影響範囲、後続対応を記載する
- 推測で補完せず、未確認事項は「未確認」と記載する
- 後続単位が同じ調査をやり直さなくて済む情報を優先する
- 既知の失敗、制約、暫定処置を隠さない
- 引き継ぎ書だけで後続単位の開始条件を判断できるようにする

## 14. 単位ごとの依頼テンプレート

```text
以下の実装単位を担当してください。

対象単位：
主資料：
前提となる完了単位：
実装範囲：
実装対象外：
実装前に報告する内容：
完了条件：
実行するテスト：
完了時に作成する報告：
```

単位ごとの依頼では、対象単位の分割設計書と本依頼書を提示し、
全体設計書・共通条件設計書は必要な範囲で参照させる。

## 15. 完了の定義

単位の完了とは、コードが存在することではない。対象範囲の実装、テスト・検証、
設計差異の報告、公開契約の整理、次工程への引き継ぎが完了していることをいう。

全体の完了とは、4単位すべてが完了し、IntegratedViewer暫定HostでHistogram単体を
確認でき、既存IntegratedViewer機能への影響がないことを確認できた状態をいう。
