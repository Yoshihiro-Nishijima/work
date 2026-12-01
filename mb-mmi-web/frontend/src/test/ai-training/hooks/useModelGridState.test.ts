import { GridLogicOperator } from "@mui/x-data-grid-pro";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";

import { useModelGridState } from "~/features/ai-training/hooks/useModelGridState";
import { createIndependentProvider } from "~/utils/asyncProviderWrapper";

describe("useModelGridState", () => {
	afterEach(() => {
		cleanup();
	});

	test("初期値が正しく設定されている", () => {
		// Arrange & Act
		const { result } = renderHook(() => useModelGridState(), {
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
				field: "createdDate",
				sort: "desc",
			},
		]);
	});

	test("paginationを更新できる", async () => {
		// Arrange
		const { result } = renderHook(() => useModelGridState(), {
			wrapper: createIndependentProvider(),
		});
		const newPagination = { pageSize: 100, page: 1 };

		// Act
		result.current.setPagination(newPagination);

		// Assert
		await waitFor(() => {
			expect(result.current.pagination).toEqual(newPagination);
		});
	});

	test("columnVisibilityModelを更新できる", async () => {
		// Arrange
		const { result } = renderHook(() => useModelGridState(), {
			wrapper: createIndependentProvider(),
		});
		const newColumnVisibility = {
			modelName: false,
			status: true,
		};

		// Act
		result.current.setColumnVisibilityModel(newColumnVisibility);

		// Assert
		await waitFor(() => {
			expect(result.current.columnVisibilityModel).toEqual(newColumnVisibility);
		});
	});

	test("filterModelを更新できる", async () => {
		// Arrange
		const { result } = renderHook(() => useModelGridState(), {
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
			logicOperator: GridLogicOperator.And,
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
		const { result } = renderHook(() => useModelGridState(), {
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
