import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { HTTPError } from "ky";
import { beforeEach, describe, expect, test, vi } from "vitest";
import * as putCategoriesMappingModule from "~/features/adc-annotation/api/putCategoriesMapping";
import * as useDataset from "~/features/adc-annotation/hooks/useDataset";
import * as useDatasetDefectModule from "~/features/adc-annotation/hooks/useDatasetDefect";
import * as useDatasetRunModule from "~/features/adc-annotation/hooks/useDatasetRun";
import { useRemapCategories } from "~/features/adc-annotation/hooks/useRemapCategories";
import {
	type PutCategoryMappingParam,
	UNSET_CATEGORY,
} from "~/features/adc-annotation/types";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

const mockUpdates: PutCategoryMappingParam[] = [
	{ fromCategory: UNSET_CATEGORY, toCategory: 2 },
	{ fromCategory: 3, toCategory: 4 },
	{ fromCategory: 5, toCategory: UNSET_CATEGORY },
];

const mockPutCategoriesMapping = vi.fn();
const resetRun = vi.fn();

vi.spyOn(putCategoriesMappingModule, "putCategoriesMapping").mockImplementation(
	mockPutCategoriesMapping,
);
vi.spyOn(useDataset, "useDataset").mockImplementation(() => ({
	datasetName: "test-dataset",
	datasetType: "ADC",
	setDatasetName: vi.fn(),
	setDatasetType: vi.fn(),
}));
vi.spyOn(useDatasetRunModule, "useDatasetRun").mockReturnValue({
	runState: "NOT_STARTED",
	message: undefined,
	runDataset: vi.fn(),
	resetRun,
});

describe("useRemapCategories", () => {
	beforeEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("初期状態", () => {
		const { result } = renderHook(() => useRemapCategories(), { wrapper });
		expect(result.current.isRunning).toBe(false);
		expect(result.current.isRemapped).toBeUndefined();
		expect(result.current.message).toBeUndefined();
	});

	test("remap: 成功時", async () => {
		mockPutCategoriesMapping.mockResolvedValue(87);

		const setDatasetDefect = vi.fn();
		vi.spyOn(useDatasetDefectModule, "useDatasetDefect").mockImplementation(
			() => ({
				total: 0,
				defectList: [],
				sort: [],
				filter: undefined,
				pagination: { pageSize: 10000, page: 0 },
				setPagination: vi.fn(),
				setSort: vi.fn(),
				setFilter: vi.fn(),
				setDatasetDefect,
				columnVisibilityModel: undefined,
				setColumnVisibilityModel: vi.fn(),
			}),
		);

		const { result } = renderHook(() => useRemapCategories(), { wrapper });

		act(() => {
			result.current.remap(mockUpdates);
		});

		// 実行中フラグ
		expect(result.current.isRunning).toBe(true);

		// API呼び出しの確認
		expect(mockPutCategoriesMapping).toHaveBeenCalledWith(
			"ADC",
			"test-dataset",
			mockUpdates,
			expect.any(AbortSignal),
		);

		await waitFor(() => {
			expect(result.current.isRunning).toBe(false);
		});

		expect(result.current.isRemapped).toBe(true);
		expect(result.current.message).toBe("Remap completed. Updated 87 rows.");

		// 成功時に setDatasetDefect が呼ばれることを確認
		expect(setDatasetDefect).toHaveBeenCalledTimes(1);
		// 成功時に resetRun が呼ばれることを確認
		expect(resetRun).toHaveBeenCalledTimes(1);
	});

	test("remap: HTTPError 発生時", async () => {
		const mockResponse = new Response(
			JSON.stringify({ error: "Error message 1" }),
			{ status: 400 },
		);
		const request = new Request("http://test");
		const httpError = new HTTPError(mockResponse, request, {
			method: "PUT",
			retry: { limit: 0 },
			prefixUrl: "",
			onDownloadProgress: undefined,
		});
		mockPutCategoriesMapping.mockRejectedValue(httpError);

		const { result } = renderHook(() => useRemapCategories(), { wrapper });

		act(() => {
			result.current.remap(mockUpdates);
		});

		await waitFor(() => {
			expect(result.current.isRunning).toBe(false);
		});

		expect(result.current.isRemapped).toBe(false);
		await waitFor(() => {
			expect(result.current.message).toBe("Error message 1");
		});
	});

	test("reset: 成功後に reset で状態初期化される", async () => {
		mockPutCategoriesMapping.mockResolvedValue(10);

		const { result } = renderHook(() => useRemapCategories(), { wrapper });

		act(() => {
			result.current.remap(mockUpdates);
		});

		await waitFor(() => {
			expect(result.current.isRunning).toBe(false);
		});

		expect(result.current.isRemapped).toBe(true);
		expect(result.current.message).toBe("Remap completed. Updated 10 rows.");

		// reset を呼ぶ
		act(() => {
			result.current.reset();
		});

		expect(result.current.isRunning).toBe(false);
		expect(result.current.isRemapped).toBeUndefined();
		expect(result.current.message).toBeUndefined();
	});
});
