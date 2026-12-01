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

Snapshot準備API Requestは次のJSONを受け取る。

```json
{
  "resultName": "result-name",
  "forceRefresh": false
}
```

`forceRefresh`は省略可能で、省略時は`false`とする。
`device`／`path`はFrontendから受け取らない。Backendは既存の設定済みResultルートから
ResultPathを解決し、正規化パスがルート配下にあることを検証する。Histogram Query APIは
`resultName`を再送せず、Opaqueな`snapshotId`からBackendが対象Resultを解決する。

Frontendの既存Result参照元はURL上の`resultName`であり、`ResultsRecord`に
`device`／`path`は含まれない。Backendは`Settings.result_path(name)`に相当する既存経路で
ResultPathと`images.db`を解決する。Result名が設定済みResultルート内で一意に解決できる
ことを前提とする。既存のResult名検証・ルート配下確認の実装有無は着手前に調査し、
不足があれば既存規約に沿った対応案を報告する。

準備Responseは`ready`または`creating`の判別Unionとする。Job状態は
`PROCESSING`、`COMPLETED`、`FAILED`、`CANCELED`を使用する。
準備APIは`ready`の場合、Queryに必要な`SnapshotReference`（`snapshotSetId`と
`snapshotId`）を返す。`creating`の場合は`jobId`を返す。Job完了後のSnapshot取得APIも
同じ`SnapshotReference`を返し、Job進捗APIはSnapshotReferenceを含めない。

```ts
type PrepareHistogramSnapshotResponse =
  | {
      kind: "ready";
      snapshot: SnapshotReference;
    }
  | {
      kind: "creating";
      jobId: string;
    };

type GetHistogramSnapshotResponse = {
  snapshot: SnapshotReference;
};
```

Histogram QueryはSnapshot ID、field、`filterConditions`、
`categoryConditions`、先行Slider条件を受け取る。HTTP DTOと内部Queryは分離する。
`categoryConditions: null`はカテゴリ条件を適用しない状態、`categoryConditions: []`は
該当カテゴリなし（0件）として扱う。DTO検証・Query変換でこの区別を保持し、
空配列を条件なしや全件取得へ正規化してはならない。

## 4. Snapshot

- API入力のResult識別は`resultName`のみ
- Backendは既存の設定済みResultルートを使ってResultPathを解決し、
  正規化パスがルート配下であることを検証する
- クライアントからファイルシステムパスを受け取らない
- Snapshot共有キーにはBackend解決済みの正規化パスと`sourceFingerprint`を使う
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

ログには`resultName`、jobId、snapshotId、field、エラー分類を記録し、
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
