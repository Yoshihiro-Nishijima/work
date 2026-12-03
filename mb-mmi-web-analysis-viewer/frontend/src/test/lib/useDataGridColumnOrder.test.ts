import type { GridColDef } from "@mui/x-data-grid-pro";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";
import { useDataGridColumnOrder } from "~/lib/useDataGridColumnOrder";
import { createIndependentProvider } from "~/utils/asyncProviderWrapper";

describe("useDataGridColumnOrder", () => {
	afterEach(() => {
		cleanup();
	});

	// テストデータ: カラム定義
	const sampleColumns: GridColDef[] = [
		{ field: "id", headerName: "ID", width: 70 },
		{ field: "name", headerName: "Name", width: 150 },
		{ field: "age", headerName: "Age", width: 100 },
		{ field: "status", headerName: "Status", width: 120 },
	];

	test("初期状態 - カラム順序モデルが空の場合、元のカラム配列がそのまま返される", () => {
		// Arrange: 独立したProviderインスタンスで初期化
		const wrapper = createIndependentProvider();

		// Act: フックをレンダリング
		const { result } = renderHook(
			() => useDataGridColumnOrder(sampleColumns, "test-grid-1"),
			{ wrapper },
		);

		// Assert: 元の配列と同じ
		expect(result.current.orderedColumns).toEqual(sampleColumns);
		expect(result.current.columnOrderModel).toEqual([]);
	});

	test("カラム順序変更 - handleColumnOrderChange を実行すると順序が更新される", () => {
		// Arrange: 独立したProviderインスタンスで初期化
		const wrapper = createIndependentProvider();
		const { result } = renderHook(
			() => useDataGridColumnOrder(sampleColumns, "test-grid-2"),
			{ wrapper },
		);

		// Act: カラム順序を変更（index 0 -> index 2）
		act(() => {
			result.current.handleColumnOrderChange({
				column: { field: "id" },
				targetIndex: 2,
				oldIndex: 0,
			});
		});

		// Assert: カラムの順序が変更されている
		expect(result.current.columnOrderModel).toEqual([
			"name",
			"age",
			"id",
			"status",
		]);
		expect(result.current.orderedColumns.map((c) => c.field)).toEqual([
			"name",
			"age",
			"id",
			"status",
		]);
	});

	test("カラム順序変更 - 異なる位置へ複数回移動した場合、正しく順序が更新される", () => {
		// Arrange: 独立したProviderインスタンスで初期化
		const wrapper = createIndependentProvider();
		const { result } = renderHook(
			() => useDataGridColumnOrder(sampleColumns, "test-grid-3"),
			{ wrapper },
		);

		// Act: 1回目の変更（index 1 -> index 3）
		act(() => {
			result.current.handleColumnOrderChange({
				column: { field: "name" },
				targetIndex: 3,
				oldIndex: 1,
			});
		});

		// Assert: 1回目の変更後
		expect(result.current.columnOrderModel).toEqual([
			"id",
			"age",
			"status",
			"name",
		]);

		// Act: 2回目の変更（index 0 -> index 1）
		act(() => {
			result.current.handleColumnOrderChange({
				column: { field: "id" },
				targetIndex: 1,
				oldIndex: 0,
			});
		});

		// Assert: 2回目の変更後
		expect(result.current.columnOrderModel).toEqual([
			"age",
			"id",
			"status",
			"name",
		]);
		expect(result.current.orderedColumns.map((c) => c.field)).toEqual([
			"age",
			"id",
			"status",
			"name",
		]);
	});

	test("カラム順序変更 - 後ろから前への移動（index 2 -> index 1）", () => {
		// Arrange: 独立したProviderインスタンスで初期化
		const wrapper = createIndependentProvider();
		const { result } = renderHook(
			() => useDataGridColumnOrder(sampleColumns, "test-grid-3-2"),
			{ wrapper },
		);

		// Act: カラム順序を変更（index 2 -> index 1）
		act(() => {
			result.current.handleColumnOrderChange({
				column: { field: "age" },
				targetIndex: 1,
				oldIndex: 2,
			});
		});

		// Assert: カラムの順序が変更されている
		expect(result.current.columnOrderModel).toEqual([
			"id",
			"age",
			"name",
			"status",
		]);
		expect(result.current.orderedColumns.map((c) => c.field)).toEqual([
			"id",
			"age",
			"name",
			"status",
		]);
	});

	test("カラム定義の変更 - columns プロパティが変更されると orderedColumns も更新される", () => {
		// Arrange: 独立したProviderインスタンスで初期化
		const wrapper = createIndependentProvider();
		const { result, rerender } = renderHook(
			({ cols }) => useDataGridColumnOrder(cols, "test-grid-4"),
			{
				wrapper,
				initialProps: { cols: sampleColumns },
			},
		);

		// Act: カラム順序を変更
		act(() => {
			result.current.handleColumnOrderChange({
				column: { field: "id" },
				targetIndex: 2,
				oldIndex: 0,
			});
		});

		// Assert: 変更後の順序が反映される
		expect(result.current.orderedColumns.map((c) => c.field)).toEqual([
			"name",
			"age",
			"id",
			"status",
		]);

		// Act: 新しいカラム定義に更新
		const newColumns: GridColDef[] = [
			{ field: "id", headerName: "ID", width: 70 },
			{ field: "name", headerName: "Name", width: 150 },
			{ field: "email", headerName: "Email", width: 200 },
		];
		rerender({ cols: newColumns });

		// Assert: 新しいカラム定義に基づいて orderedColumns が更新される
		// 既存の順序モデルに存在するフィールドが優先され、新しいフィールドは後ろに追加される
		expect(result.current.orderedColumns.map((c) => c.field)).toEqual([
			"name",
			"id",
			"email",
		]);
	});

	test("setColumnOrderModel - 直接順序モデルを設定できる", () => {
		// Arrange: 独立したProviderインスタンスで初期化
		const wrapper = createIndependentProvider();
		const { result } = renderHook(
			() => useDataGridColumnOrder(sampleColumns, "test-grid-5"),
			{ wrapper },
		);

		// Act: 直接順序モデルを設定
		act(() => {
			result.current.setColumnOrderModel(["status", "age", "name", "id"]);
		});

		// Assert: 設定した順序が反映される
		expect(result.current.columnOrderModel).toEqual([
			"status",
			"age",
			"name",
			"id",
		]);
		expect(result.current.orderedColumns.map((c) => c.field)).toEqual([
			"status",
			"age",
			"name",
			"id",
		]);
	});

	test("エッジケース - カラム順序モデルに存在しないフィールドが含まれている場合は無視される", () => {
		// Arrange: 独立したProviderインスタンスで初期化
		const wrapper = createIndependentProvider();
		const { result } = renderHook(
			() => useDataGridColumnOrder(sampleColumns, "test-grid-6"),
			{ wrapper },
		);

		// Act: 存在しないフィールドを含む順序モデルを設定
		act(() => {
			result.current.setColumnOrderModel([
				"name",
				"nonexistent",
				"id",
				"status",
			]);
		});

		// Assert: 存在しないフィールドは無視され、元のカラムで不足分が後ろに追加される
		expect(result.current.orderedColumns.map((c) => c.field)).toEqual([
			"name",
			"id",
			"status",
			"age",
		]);
	});

	test("エッジケース - 空のカラム配列の場合", () => {
		// Arrange: 独立したProviderインスタンスで初期化
		const wrapper = createIndependentProvider();

		// Act: 空のカラム配列でフックをレンダリング
		const { result } = renderHook(
			() => useDataGridColumnOrder([], "test-grid-7"),
			{ wrapper },
		);

		// Assert: orderedColumns も空
		expect(result.current.orderedColumns).toEqual([]);
		expect(result.current.columnOrderModel).toEqual([]);
	});

	test("異なる atomKey を使用した場合、状態が独立している", () => {
		// Arrange: 同じProviderインスタンスを共有
		const wrapper = createIndependentProvider();

		// Act: 異なる atomKey で2つのフックインスタンスをレンダリング
		const { result: result1 } = renderHook(
			() => useDataGridColumnOrder(sampleColumns, "grid-a"),
			{ wrapper },
		);
		const { result: result2 } = renderHook(
			() => useDataGridColumnOrder(sampleColumns, "grid-b"),
			{ wrapper },
		);

		// Act: result1 でカラム順序を変更
		act(() => {
			result1.current.handleColumnOrderChange({
				column: { field: "id" },
				targetIndex: 3,
				oldIndex: 0,
			});
		});

		// Assert: result1 は変更される
		expect(result1.current.columnOrderModel).toEqual([
			"name",
			"age",
			"status",
			"id",
		]);

		// Assert: result2 は変更されない（初期状態のまま）
		expect(result2.current.columnOrderModel).toEqual([]);
		expect(result2.current.orderedColumns).toEqual(sampleColumns);
	});

	test("境界値テスト - targetIndex が 0 の場合、カラムが先頭に移動する", () => {
		// Arrange: 独立したProviderインスタンスで初期化
		const wrapper = createIndependentProvider();
		const { result } = renderHook(
			() => useDataGridColumnOrder(sampleColumns, "test-grid-8"),
			{ wrapper },
		);

		// Act: index 3 のカラムを index 0 に移動
		act(() => {
			result.current.handleColumnOrderChange({
				column: { field: "status" },
				targetIndex: 0,
				oldIndex: 3,
			});
		});

		// Assert: カラムが先頭に移動
		expect(result.current.orderedColumns.map((c) => c.field)).toEqual([
			"status",
			"id",
			"name",
			"age",
		]);
	});

	test("境界値テスト - targetIndex が最後の位置の場合、カラムが末尾に移動する", () => {
		// Arrange: 独立したProviderインスタンスで初期化
		const wrapper = createIndependentProvider();
		const { result } = renderHook(
			() => useDataGridColumnOrder(sampleColumns, "test-grid-9"),
			{ wrapper },
		);

		// Act: index 0 のカラムを index 3 (最後) に移動
		act(() => {
			result.current.handleColumnOrderChange({
				column: { field: "id" },
				targetIndex: 3,
				oldIndex: 0,
			});
		});

		// Assert: カラムが末尾に移動
		expect(result.current.orderedColumns.map((c) => c.field)).toEqual([
			"name",
			"age",
			"status",
			"id",
		]);
	});

	test("境界値テスト - 同じ位置への移動の場合、順序は変わらない", () => {
		// Arrange: 独立したProviderインスタンスで初期化
		const wrapper = createIndependentProvider();
		const { result } = renderHook(
			() => useDataGridColumnOrder(sampleColumns, "test-grid-10"),
			{ wrapper },
		);

		// Act: 同じ位置への移動
		act(() => {
			result.current.handleColumnOrderChange({
				column: { field: "name" },
				targetIndex: 1,
				oldIndex: 1,
			});
		});

		// Assert: 順序は変わらない（初期状態と同じ）
		expect(result.current.orderedColumns.map((c) => c.field)).toEqual([
			"id",
			"name",
			"age",
			"status",
		]);
	});
});
