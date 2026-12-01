import { GridLogicOperator } from "@mui/x-data-grid-pro";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";

import { useResultsGridState } from "~/features/job-manager-info/hooks/useResultsGridState";
import { createIndependentProvider } from "~/utils/asyncProviderWrapper";

describe("useResultsGridState", () => {
	afterEach(() => {
		cleanup();
	});

	test("初期値が正しく設定されている", () => {
		// Arrange & Act
		const { result } = renderHook(() => useResultsGridState(), {
			wrapper: createIndependentProvider(),
		});

		// Assert
		expect(result.current.pagination).toEqual({
			pageSize: 50,
			page: 0,
		});
		expect(result.current.columnVisibilityModel).toEqual({
			idw: false,
			idp: false,
			lotID: false,
			processID: false,
		});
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
		const { result } = renderHook(() => useResultsGridState(), {
			wrapper: createIndependentProvider(),
		});
		const newPagination = { pageSize: 25, page: 3 };

		// Act
		result.current.setPagination(newPagination);

		// Assert
		await waitFor(() => {
			expect(result.current.pagination).toEqual(newPagination);
		});
	});

	test("columnVisibilityModelを更新できる", async () => {
		// Arrange
		const { result } = renderHook(() => useResultsGridState(), {
			wrapper: createIndependentProvider(),
		});
		const newColumnVisibility = {
			idw: true,
			idp: true,
			lotID: true,
			processID: true,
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
		const { result } = renderHook(() => useResultsGridState(), {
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
		const { result } = renderHook(() => useResultsGridState(), {
			wrapper: createIndependentProvider(),
		});
		const newSort = [
			{
				field: "name",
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
