# Analysis Viewer ヒストグラム実装設計 03
## Frontend State・Provider・Hook

## 1. 目的

第1単位のDomain型と第2単位のBackend APIを利用し、List専用状態管理、
Provider、Query Service、Feature Hookを実装する。

## 2. 実装境界

- Listインスタンス専用Jotai Store
- `DefectHistogramProvider`
- `BackendDefectHistogramProvider`
- `DefectHistogramQueryService`
- `useValueRangeFilterList`
- Snapshot準備状態と行状態の変換

既存IntegratedViewerのAtom、Hook、Providerは直接変更せず、Abort・世代管理の
考え方だけを踏襲する。

## 3. StoreとHook

Atomは`ValueRangeFilterListModel`の唯一の状態所有者とする。Hook内で同じ状態を
別Stateとして複製しない。

Snapshot準備完了時は、次の6項目をこの順序で選択済みの行として初期化し、6行の
Histogram取得を上から順に開始する。各行は全データ範囲で初期化し、初期状態では
Slider条件を生成しない。Snapshot準備中・失敗時も初期6項目を保持する。
準備中はList全体をLoading表示し、行のfieldは設定済みでstatusは`loading`とするが、
Snapshot準備完了まではHistogram Queryを実行しない。準備失敗時は選択済みの行を保持して
List全体Errorを表示し、Snapshot切替時は行・Range・Histogram結果を初期状態へ戻す。

| 表示項目 | `DefectHistogramField` |
|---|---|
| Abnormality | `abnormality` |
| Size X | `width` |
| Size Y | `height` |
| Gray | `gray` |
| Gray Diff | `grayDiff` |
| Area | `area` |

`unconfigured`は追加した項目未選択行にのみ使い、初期6行には使用しない。

公開操作：

```ts
selectField(rowId, field)
setSelectedRange(rowId, range)
addRow()
removeRow(rowId)
clearRows()
reorderRows(sourceRowId, targetRowId)
reload()
```

公開状態：

```ts
{
  model,
  actions,
  isInteractive,
  sliderConditions
}
```

## 4. Query Service

責務：

- debounce
- Abort
- request generation
- 古いResponseの破棄
- Provider呼び出し
- Snapshot 404時の再準備を1回だけ許可

行順や条件論理はQuery Serviceで解釈せず、第1単位の純粋関数を使用する。

## 5. 状態遷移

- `unconfigured`：field未選択
- `loading`：Histogram取得中
- `ready`：データあり
- `empty`：`numericValueCount === 0`
- `error`：取得失敗

Snapshot準備状態は`idle`／`preparing`／`ready`／`error`で管理し、行状態と分離する。
取得開始時は直前Histogramをクリアする。Snapshotが切り替わる場合は、既存行とRangeを
破棄して上記の初期6項目へ戻す。

## 6. 条件変更

- 親Featureから`conditionVersion`が変わったら全行を上から再集計
- `filterConditions`／`categoryConditions`はStoreへ複製保存しない
- `sliderConditions`はListから親Featureへ公開する
- 古いconditionVersionのResponseは反映しない

## 7. テスト

- 初期6項目の選択済み行・追加未設定行
- 項目変更時のRange初期化
- 行削除・並べ替え・全削除
- Slider変更による後続行再集計
- Abortと古いResponse破棄
- Snapshot準備状態の変換
- Empty／Errorの行状態変換

## 8. 完了条件

- UI ComponentがHookだけでListを操作できる
- ProviderをStubへ差し替えてテストできる
- 既存IntegratedViewerの状態へ影響しない
- 次工程へHook公開API、Store初期化条件、テスト結果を引き継ぐ
