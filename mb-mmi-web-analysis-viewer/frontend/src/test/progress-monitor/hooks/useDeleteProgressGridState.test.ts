import { GridLogicOperator } from "@mui/x-data-grid-pro";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";

import { useDeleteProgressGridState } from "~/features/progress-monitor/hooks/useDeleteProgressGridState";
import { createIndependentProvider } from "~/utils/asyncProviderWrapper";

describe("useDeleteProgressGridState", () => {
	afterEach(() => {
		cleanup();
	});

	test("初期値が正しく設定されている", () => {
		// Arrange & Act
		const { result } = renderHook(() => useDeleteProgressGridState(), {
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
	});

	test("paginationを更新できる", async () => {
		// Arrange
		const { result } = renderHook(() => useDeleteProgressGridState(), {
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
		const { result } = renderHook(() => useDeleteProgressGridState(), {
			wrapper: createIndependentProvider(),
		});
		const newColumnVisibility = {
			jobType: false,
			status: true,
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
		const { result } = renderHook(() => useDeleteProgressGridState(), {
			wrapper: createIndependentProvider(),
		});
		result.current.setColumnVisibilityModel({ jobType: false });

		// Act
		result.current.setColumnVisibilityModel(undefined);

		// Assert
		await waitFor(() => {
			expect(result.current.columnVisibilityModel).toBeUndefined();
		});
	});

	test("filterModelを更新できる", async () => {
		// Arrange
		const { result } = renderHook(() => useDeleteProgressGridState(), {
			wrapper: createIndependentProvider(),
		});
		const newFilterModel = {
			items: [
				{
					field: "status",
					operator: "is",
					value: "Completed",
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
});
