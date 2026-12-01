import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";

import { useTrainingProgressGridState } from "~/features/progress-monitor/hooks/useTrainingProgressGridState";
import { createIndependentProvider } from "~/utils/asyncProviderWrapper";

describe("useTrainingProgressGridState", () => {
	afterEach(() => {
		cleanup();
	});

	test("初期値が正しく設定されている", () => {
		// Arrange & Act
		const { result } = renderHook(() => useTrainingProgressGridState(), {
			wrapper: createIndependentProvider(),
		});

		// Assert
		expect(result.current.columnVisibilityModel).toBeUndefined();
		expect(result.current.sort).toEqual([
			{
				field: "submitDate",
				sort: "desc",
			},
		]);
	});

	test("columnVisibilityModelを更新できる", async () => {
		// Arrange
		const { result } = renderHook(() => useTrainingProgressGridState(), {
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
			expect(result.current.columnVisibilityModel).toEqual(newColumnVisibility);
		});
	});

	test("sortを更新できる", async () => {
		// Arrange
		const { result } = renderHook(() => useTrainingProgressGridState(), {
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

	test("複数のsort条件を設定できる", async () => {
		// Arrange
		const { result } = renderHook(() => useTrainingProgressGridState(), {
			wrapper: createIndependentProvider(),
		});
		const multiSort = [
			{
				field: "status",
				sort: "asc" as const,
			},
			{
				field: "submitDate",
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

	test("columnVisibilityModelとsortを同時に更新できる", async () => {
		// Arrange
		const { result } = renderHook(() => useTrainingProgressGridState(), {
			wrapper: createIndependentProvider(),
		});

		const newColumnVisibility = { processState: false };
		const newSort = [{ field: "progress", sort: "desc" as const }];

		// Act
		result.current.setColumnVisibilityModel(newColumnVisibility);
		result.current.setSort(newSort);

		// Assert
		await waitFor(() => {
			expect(result.current.columnVisibilityModel).toEqual(newColumnVisibility);
			expect(result.current.sort).toEqual(newSort);
		});
	});
});
