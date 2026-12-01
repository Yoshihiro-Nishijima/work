---
agent: 'agent'
description: '現ブランチの修正内容でユニットテストに反映する'
tools: ['search', 'todo', 'edit', 'read', ]
---

### 目的
- 現在のブランチで変更したコード(*.py)について、以下を自動生成・補助する。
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
- AAA パターン（Arrange-Act-Assert）で段落コメントを付与
- 関連するテストケースは`class Test[ClassName]:`の形式でグループ化する
  ```python
  class TestDatasetManager:
      """DatasetManagerのテストクラス"""

      @pytest.mark.anyio
      async def test_exists_dataset_in_db(self, dataset_manager, dataset_engine):
          """DBにDatasetが存在する場合True"""
          # Arrange
          ...
          # Act
          ...
          # Assert
          ...
  ```

### Fixture活用
- 共通のテストデータやモックは`@pytest.fixture`で定義して再利用する
- fixtureには必ずdocstringで説明を記載する
- 必要に応じてスコープを指定する (`scope="function"` (デフォルト), `"class"`, `"module"`)
  ```python
  @pytest.fixture
  def dataset_engine():
      """テスト用のインメモリDataset DBエンジン"""
      from sqlalchemy import create_engine
      
      engine = create_engine("sqlite:///:memory:")
      Dataset.__table__.create(bind=engine, checkfirst=True)
      
      yield engine
      
      engine.dispose()

  @pytest.fixture(scope="module")
  def shared_data():
      """モジュール全体で共有するテストデータ"""
      return {...}
  ```

### Parametrizeテスト
- 同様のロジックを複数パターンでテストする場合は`@pytest.mark.parametrize`を使用する
  ```python
  @pytest.mark.parametrize("job_type", ["Trainable D2DB", "Trainable D2D", "D2D", "C2C"])
  def test_num_defects_validation(job_type):
      with pytest.raises(ValidationError):
          Common.model_validate({"jobType": job_type, "numDefects": 0})
  
  @pytest.mark.parametrize(
      "input_value,expected",
      [
          (10, 20),
          (5, 10),
          (0, 0),
      ]
  )
  def test_calculation(input_value, expected):
      assert calculate(input_value) == expected
  ```

### 依存・モック方針
- APIエンドポイントのテストでは、`fastapi.testclient.TestClient` を使用して、APIリクエストを送信して検証する。
  ```python
  from fastapi.testclient import TestClient
  from webapp.main import app

  client = TestClient(app)
  response = client.get("/api/models/hoge")
  ```
- ファイルI/O関連を含むテストについては、必要なファイルを`tmp_path`に作成し、ファイルパス取得処理をモックで書き換えることでテストする。※ tmp_path はテスト後に削除される一時ディレクトリ
  ```python
  def test_segmentation_image(tmp_path):
      data_dir = tmp_path / "mmi/data"
      dataset_dir = data_dir / "Model/D2D/MyModel/Dataset"
      app.dependency_overrides[aget_settings] = lambda: Settings(
          data_dir=pathlib.Path(data_dir)
      )
      os.makedirs(dataset_dir, exist_ok=True)
      segmentation = pathlib.Path(dataset_dir, "001_0001_0000001_001_lbl.png")
      segmentation.touch()
  ```
- DB関連を含むテストについては、`tmp_path`にSQLite3のDBを作成して、DB取得処理をモックで書き換えることでテストする。
  ```python
  def test_add_delete_queue(tmp_path):
      db_path = tmp_path / "data.db"
      engine = create_engine(f"sqlite:///file:{db_path}?uri=true")

      # 必要なデータを追加するSQL発行処理(tests/dbutils/__init__.py)
      create_results(engine)

      # DB接続処理をテスト用DBのものに書き換え
      def _get_test_data_db():
          with engine.connect() as conn:
              yield conn
      app.dependency_overrides[get_data_db] = _get_test_data_db
  ```
- テスト用ダミークラスを作成する場合は、テストに必要な最小限のメソッドのみ実装する
  ```python
  class DummyDeleteQueueService:
      """Simplified DeleteQueueService for testing."""
      
      def __init__(self):
          self.jobs = {}
      
      async def add(self, results, tool_datas=None):
          """Add results to delete queue."""
          # テストに必要な最小限の実装
          ...
  ```

### クリーンアップ処理
- `app.dependency_overrides`を使用した場合は、必ず`try-finally`ブロックでクリーンアップする
  ```python
  def test_segmentation_image(tmp_path):
      app.dependency_overrides[aget_settings] = lambda: Settings(...)
      
      try:
          response = client.get("/models/MyModel/1-1-1-1-segmentation.png")
          assert response.status_code == 200
      finally:
          app.dependency_overrides = {}
          # または app.dependency_overrides.clear()
  ```
- DBエンジンやリソースを使用する場合は、適切にクローズ/破棄する
  ```python
  @pytest.fixture
  def dataset_engine():
      engine = create_engine("sqlite:///:memory:")
      yield engine
      engine.dispose()  # クリーンアップ
  ```

### プライベートメンバーへのアクセス
- テスト対象がプライベートメンバー(アンダースコア始まり)にアクセスする必要がある場合、ファイル冒頭に`# ruff: noqa: SLF001`を追加
  ```python
  # ruff: noqa: SLF001
  from pathlib import Path
  from unittest.mock import Mock
  
  def test_private_method():
      obj = MyClass()
      result = obj._private_method()  # プライベートメソッドへのアクセス
      assert result == expected
  ```

### 非同期テスト
- 非同期テストには`@pytest.mark.anyio`を使用する (conftest.pyで`anyio_backend`が設定済み)
  ```python
  @pytest.mark.anyio
  async def test_async_function():
      result = await async_operation()
      assert result is True
  ```

### カバレッジ
- 正常系・主要異常系を網羅

