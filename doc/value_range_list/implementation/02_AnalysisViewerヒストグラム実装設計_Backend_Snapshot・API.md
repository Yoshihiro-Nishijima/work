# Analysis Viewer ヒストグラム実装設計 02
## Backend Snapshot・Job・API

## 1. 目的

Histogram用SnapshotとQuery APIを実装する。既存IntegratedViewer Histogram APIは変更せず、
Analysis Viewer専用APIを追加する。

## 2. 実装境界

再利用するもの：

- 既存Histogramの計算処理
- `dataMin`／`dataMax`／`edges`／`counts`／`categories`
- `matchedCount`／`numericValueCount`
- 入力検証とBackend loggingの方式

新設するもの：

- Histogram Snapshot管理
- Snapshot Job／Registry
- Snapshot準備、Progress、Snapshot ID取得、Cancel API
- Snapshot参照を受け取るHistogram Query API

Dataset Jobは状態・進捗・Cancelの規約だけを踏襲し、Jobモデルは分離する。

## 3. API契約

```text
POST /api/analysis-viewer/histogram-snapshots
GET  /api/analysis-viewer/histogram-snapshots/{jobId}/progress
GET  /api/analysis-viewer/histogram-snapshots/jobs/{jobId}/snapshot
POST /api/analysis-viewer/histogram-snapshots/{jobId}/cancel
POST /api/analysis-viewer/histogram-snapshots/{snapshotId}/histogram
```

準備Responseは`ready`または`creating`の判別Unionとする。Job状態は
`PROCESSING`、`COMPLETED`、`FAILED`、`CANCELED`を使用する。

Histogram QueryはSnapshot ID、field、`filterConditions`、
`categoryConditions`、先行Slider条件を受け取る。HTTP DTOと内部Queryは分離する。
`categoryConditions: null`はカテゴリ条件を適用しない状態、`categoryConditions: []`は
該当カテゴリなし（0件）として扱う。DTO検証・Query変換でこの区別を保持し、
空配列を条件なしや全件取得へ正規化してはならない。

## 4. Snapshot

- Result識別は`device`、`name`、`path`
- Snapshot IDはOpaque ID
- 同一Result・同一データ世代の完成Snapshotは共有する
- Snapshotは作成後に変更しない
- Idle TTLは6時間
- Job保持期間とSnapshot TTLは別管理
- 404による自動再準備はFrontend側で1回だけ許可

## 5. 状態・エラー

- Snapshot準備中：List全体`preparing`
- Snapshot準備失敗：List全体`error`
- Snapshot不存在・期限切れ：404
- Query入力不正：4xx
- 集計失敗：5xx
- Abortや古いResponseは通常エラーとして記録しない

ログにはResult識別、jobId、snapshotId、field、エラー分類を記録し、
生の条件値や欠陥データを不要に出力しない。

## 6. 配置とテスト

- Backend Feature：`mbmmi/analysis_viewer_histogram/`または既存構成に準じた専用Package
- Router：`webapp/routers/api/`へ専用Routerを追加し、`api/__init__.py`へ登録
- テスト：Snapshot管理、Job遷移、DTO検証、Query、404／409／5xxを追加

実際のPackage名は既存Backend構成に合わせ、変更理由を引き継ぎ書へ記載する。

## 7. 完了条件

- 既存IntegratedViewer APIが無変更である
- Snapshot準備からHistogram Queryまで単独検証できる
- Job状態、Snapshot状態、HTTP状態が契約どおりである
- Backendテストが通過する
- 次工程が利用するAPI DTO、Endpoint、エラー形式を引き継ぎ書へ記載する
