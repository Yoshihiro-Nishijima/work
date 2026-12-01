import { GridLogicOperator } from "@mui/x-data-grid-pro";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";

import { useDatasetGridState } from "~/features/ai-training/hooks/useDatasetGridState";
import { createIndependentProvider } from "~/utils/asyncProviderWrapper";

describe("useDatasetGridState", () => {
	afterEach(() => {
		cleanup();
	});

	test("初期値が正しく設定されている", () => {
		// Arrange & Act
		const { result } = renderHook(() => useDatasetGridState(), {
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
		const { result } = renderHook(() => useDatasetGridState(), {
			wrapper: createIndependentProvider(),
		});
		const newPagination = { pageSize: 100, page: 2 };

		// Act
		result.current.setPagination(newPagination);

		// Assert
		await waitFor(() => {
			expect(result.current.pagination).toEqual(newPagination);
		});
	});

	test("columnVisibilityModelを更新できる", async () => {
		// Arrange
		const { result } = renderHook(() => useDatasetGridState(), {
			wrapper: createIndependentProvider(),
		});
		const newColumnVisibility = {
			datasetName: false,
			datasetType: true,
		};

		// Act
		result.current.setColumnVisibilityModel(newColumnVisibility);

		// Assert
		await waitFor(() => {
			expect(result.current.columnVisibilityModel).toEqual(newColumnVisibility);
		});
	});

	test("columnVisibilityModelをundefinedに設定できる", async () => {
		// Arrange
		const { result } = renderHook(() => useDatasetGridState(), {
			wrapper: createIndependentProvider(),
		});
		result.current.setColumnVisibilityModel({ datasetName: false });

		// Act
		result.current.setColumnVisibilityModel(undefined);

		// Assert
		await waitFor(() => {
			expect(result.current.columnVisibilityModel).toBeUndefined();
		});
	});

	test("filterModelを更新できる", async () => {
		// Arrange
		const { result } = renderHook(() => useDatasetGridState(), {
			wrapper: createIndependentProvider(),
		});
		const newFilterModel = {
			items: [
				{
					field: "datasetName",
					operator: "contains",
					value: "test",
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
		const { result } = renderHook(() => useDatasetGridState(), {
			wrapper: createIndependentProvider(),
		});
		const newSort = [
			{
				field: "lastModifiedDate",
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

	test("複数のsort条件を設定できる", async () => {
		// Arrange
		const { result } = renderHook(() => useDatasetGridState(), {
			wrapper: createIndependentProvider(),
		});
		const multiSort = [
			{
				field: "datasetType",
				sort: "asc" as const,
			},
			{
				field: "createdDate",
				sort: "desc" as const,
			},
		];

		// Act
		result.current.setSort(multiSort);

		// Assert
		await waitFor(() => {
			expect(result.current.sort).toEqual(multiSort);
		});
	});

	test("全ての状態を同時に更新できる", async () => {
		// Arrange
		const { result } = renderHook(() => useDatasetGridState(), {
			wrapper: createIndependentProvider(),
		});

		const newPagination = { pageSize: 100, page: 5 };
		const newColumnVisibility = { datasetName: false };
		const newFilterModel = {
			items: [{ field: "datasetType", operator: "is", value: "Training" }],
			logicOperator: GridLogicOperator.And,
		};
		const newSort = [{ field: "datasetName", sort: "asc" as const }];

		// Act
		result.current.setPagination(newPagination);
		result.current.setColumnVisibilityModel(newColumnVisibility);
		result.current.setFilterModel(newFilterModel);
		result.current.setSort(newSort);

		// Assert
		await waitFor(() => {
			expect(result.current.pagination).toEqual(newPagination);
			expect(result.current.columnVisibilityModel).toEqual(newColumnVisibility);
			expect(result.current.filterModel).toEqual(newFilterModel);
			expect(result.current.sort).toEqual(newSort);
		});
	});
});
