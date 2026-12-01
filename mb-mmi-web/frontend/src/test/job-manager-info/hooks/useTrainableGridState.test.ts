import { GridLogicOperator } from "@mui/x-data-grid-pro";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";

import { useTrainableGridState } from "~/features/job-manager-info/hooks/useTrainableGridState";
import { createIndependentProvider } from "~/utils/asyncProviderWrapper";

describe("useTrainableGridState", () => {
	afterEach(() => {
		cleanup();
	});

	describe("D2D タイプ", () => {
		test("初期値が正しく設定されている", () => {
			// Arrange & Act
			const { result } = renderHook(() => useTrainableGridState("D2D"), {
				wrapper: createIndependentProvider(),
			});

			// Assert
			expect(result.current.pagination).toEqual({
				pageSize: 50,
				page: 0,
			});
			expect(result.current.columnVisibilityModel).toBeUndefined();
			expect(result.current.filterModel).toEqual({
				items: [],
				logicOperator: GridLogicOperator.And,
			});
			expect(result.current.sort).toEqual([
				{
					field: "executionDate",
					sort: "desc",
				},
			]);
		});

		test("paginationを更新できる", async () => {
			// Arrange
			const { result } = renderHook(() => useTrainableGridState("D2D"), {
				wrapper: createIndependentProvider(),
			});
			const newPagination = { pageSize: 25, page: 2 };

			// Act
			result.current.setPagination(newPagination);

			// Assert
			await waitFor(() => {
				expect(result.current.pagination).toEqual(newPagination);
			});
		});

		test("columnVisibilityModelを更新できる", async () => {
			// Arrange
			const { result } = renderHook(() => useTrainableGridState("D2D"), {
				wrapper: createIndependentProvider(),
			});
			const newColumnVisibility = {
				status: false,
				modelName: true,
			};

			// Act
			result.current.setColumnVisibilityModel(newColumnVisibility);

			// Assert
			await waitFor(() => {
				expect(result.current.columnVisibilityModel).toEqual(
					newColumnVisibility,
				);
			});
		});

		test("filterModelを更新できる", async () => {
			// Arrange
			const { result } = renderHook(() => useTrainableGridState("D2D"), {
				wrapper: createIndependentProvider(),
			});
			const newFilterModel = {
				items: [
					{
						field: "status",
						operator: "is",
						value: "success",
					},
				],
				logicOperator: GridLogicOperator.Or,
			};

			// Act
			result.current.setFilterModel(newFilterModel);

			// Assert
			await waitFor(() => {
				expect(result.current.filterModel).toEqual(newFilterModel);
			});
		});

		test("sortを更新できる", async () => {
			// Arrange
			const { result } = renderHook(() => useTrainableGridState("D2D"), {
				wrapper: createIndependentProvider(),
			});
			const newSort = [
				{
					field: "modelName",
					sort: "asc" as const,
				},
			];

			// Act
			result.current.setSort(newSort);

			// Assert
			await waitFor(() => {
				expect(result.current.sort).toEqual(newSort);
			});
		});
	});

	describe("D2DB タイプ", () => {
		test("初期値が正しく設定されている", () => {
			// Arrange & Act
			const { result } = renderHook(() => useTrainableGridState("D2DB"), {
				wrapper: createIndependentProvider(),
			});

			// Assert
			expect(result.current.pagination).toEqual({
				pageSize: 50,
				page: 0,
			});
			expect(result.current.columnVisibilityModel).toBeUndefined();
			expect(result.current.filterModel).toEqual({
				items: [],
				logicOperator: GridLogicOperator.And,
			});
			expect(result.current.sort).toEqual([
				{
					field: "executionDate",
					sort: "desc",
				},
			]);
		});

		test("paginationを更新できる", async () => {
			// Arrange
			const { result } = renderHook(() => useTrainableGridState("D2DB"), {
				wrapper: createIndependentProvider(),
			});
			const newPagination = { pageSize: 100, page: 3 };

			// Act
			result.current.setPagination(newPagination);

			// Assert
			await waitFor(() => {
				expect(result.current.pagination).toEqual(newPagination);
			});
		});

		test("sortを更新できる", async () => {
			// Arrange
			const { result } = renderHook(() => useTrainableGridState("D2DB"), {
				wrapper: createIndependentProvider(),
			});
			const newSort = [
				{
					field: "recipe",
					sort: "desc" as const,
				},
			];

			// Act
			result.current.setSort(newSort);

			// Assert
			await waitFor(() => {
				expect(result.current.sort).toEqual(newSort);
			});
		});
	});

	describe("D2DとD2DBの状態が独立している", () => {
		test("D2Dの変更がD2DBに影響しない", async () => {
			// Arrange
			const wrapper = createIndependentProvider();
			const { result: d2dResult } = renderHook(
				() => useTrainableGridState("D2D"),
				{ wrapper },
			);
			const { result: d2dbResult } = renderHook(
				() => useTrainableGridState("D2DB"),
				{ wrapper },
			);

			const d2dPagination = { pageSize: 10, page: 5 };
			const d2dSort = [{ field: "modelName", sort: "asc" as const }];

			// Act
			d2dResult.current.setPagination(d2dPagination);
			d2dResult.current.setSort(d2dSort);

			// Assert
			await waitFor(() => {
				expect(d2dResult.current.pagination).toEqual(d2dPagination);
				expect(d2dResult.current.sort).toEqual(d2dSort);
			});

			expect(d2dbResult.current.pagination).toEqual({
				pageSize: 50,
				page: 0,
			});
			expect(d2dbResult.current.sort).toEqual([
				{
					field: "executionDate",
					sort: "desc",
				},
			]);
		});

		test("D2DBの変更がD2Dに影響しない", async () => {
			// Arrange
			const wrapper = createIndependentProvider();
			const { result: d2dResult } = renderHook(
				() => useTrainableGridState("D2D"),
				{ wrapper },
			);
			const { result: d2dbResult } = renderHook(
				() => useTrainableGridState("D2DB"),
				{ wrapper },
			);

			const d2dbColumnVisibility = { status: false };

			// Act
			d2dbResult.current.setColumnVisibilityModel(d2dbColumnVisibility);

			// Assert
			await waitFor(() => {
				expect(d2dbResult.current.columnVisibilityModel).toEqual(
					d2dbColumnVisibility,
				);
				expect(d2dResult.current.columnVisibilityModel).toBeUndefined();
			});
		});
	});
});
