import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";

import { useJobProgressGridState } from "~/features/progress-monitor/hooks/useJobProgressGridState";
import { createIndependentProvider } from "~/utils/asyncProviderWrapper";

describe("useJobProgressGridState", () => {
	afterEach(() => {
		cleanup();
	});

	test("初期値が正しく設定されている", () => {
		// Arrange & Act
		const { result } = renderHook(() => useJobProgressGridState(), {
			wrapper: createIndependentProvider(),
		});

		// Assert
		expect(result.current.columnVisibilityModel).toEqual({
			idw: false,
			idp: false,
			lotID: false,
			processID: false,
		});
	});

	test("columnVisibilityModelを更新できる", async () => {
		// Arrange
		const { result } = renderHook(() => useJobProgressGridState(), {
			wrapper: createIndependentProvider(),
		});
		const newColumnVisibility = {
			idw: true,
			idp: true,
			lotID: false,
			processID: false,
		};

		// Act
		result.current.setColumnVisibilityModel(newColumnVisibility);

		// Assert
		await waitFor(() => {
			expect(result.current.columnVisibilityModel).toEqual(newColumnVisibility);
		});
	});

	test("すべてのカラムを表示に設定できる", async () => {
		// Arrange
		const { result } = renderHook(() => useJobProgressGridState(), {
			wrapper: createIndependentProvider(),
		});
		const allVisible = {
			idw: true,
			idp: true,
			lotID: true,
			processID: true,
		};

		// Act
		result.current.setColumnVisibilityModel(allVisible);

		// Assert
		await waitFor(() => {
			expect(result.current.columnVisibilityModel).toEqual(allVisible);
		});
	});

	test("空のオブジェクトを設定できる", async () => {
		// Arrange
		const { result } = renderHook(() => useJobProgressGridState(), {
			wrapper: createIndependentProvider(),
		});

		// Act
		result.current.setColumnVisibilityModel({});

		// Assert
		await waitFor(() => {
			expect(result.current.columnVisibilityModel).toEqual({});
		});
	});

	test("追加のカラムを含むオブジェクトを設定できる", async () => {
		// Arrange
		const { result } = renderHook(() => useJobProgressGridState(), {
			wrapper: createIndependentProvider(),
		});
		const extendedVisibility = {
			idw: false,
			idp: false,
			lotID: false,
			processID: false,
			customColumn: true,
		};

		// Act
		result.current.setColumnVisibilityModel(extendedVisibility);

		// Assert
		await waitFor(() => {
			expect(result.current.columnVisibilityModel).toEqual(extendedVisibility);
		});
	});
});
