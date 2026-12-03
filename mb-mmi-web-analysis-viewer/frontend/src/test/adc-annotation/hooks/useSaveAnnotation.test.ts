import { act, renderHook, waitFor } from "@testing-library/react";
import { Provider } from "jotai";
import { HTTPError } from "ky";
import { createElement } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import * as putCategoriesById from "~/features/adc-annotation/api/putCategoriesById";
import * as useDataset from "~/features/adc-annotation/hooks/useDataset";
import * as useDatasetDefectModule from "~/features/adc-annotation/hooks/useDatasetDefect";
import { useSaveAnnotation } from "~/features/adc-annotation/hooks/useSaveAnnotation";
import {
	type PutCategoriesByIdParam,
	UNSET_CATEGORY,
} from "~/features/adc-annotation/types";

const wrapper = ({ children }: { children?: React.ReactNode }) => {
	return createElement(Provider, null, children);
};

// テストデータ
const mockParam: PutCategoriesByIdParam[] = [
	{ id: 1, category: 1 },
	{ id: 2, category: 2 },
	{ id: 3, category: UNSET_CATEGORY },
];

describe("useSaveAnnotation", () => {
	let mockPutCategoriesById: ReturnType<typeof vi.fn>;

	beforeEach(() => {
		vi.clearAllMocks();
		mockPutCategoriesById = vi.fn();
		vi.spyOn(putCategoriesById, "putCategoriesById").mockImplementation(
			mockPutCategoriesById,
		);
		vi.spyOn(useDataset, "useDataset").mockImplementation(() => ({
			datasetName: "test-dataset",
			datasetType: "ADC",
			setDatasetName: vi.fn(),
			setDatasetType: vi.fn(),
		}));
	});

	test("初期状態: ", () => {
		const { result } = renderHook(() => useSaveAnnotation(), { wrapper });

		expect(result.current.isSaving).toBe(false);
		expect(result.current.isAnnotationSaved).toBeUndefined();
		expect(result.current.message).toBeUndefined();
	});

	test("saveAnnotation: 成功時", async () => {
		mockPutCategoriesById.mockResolvedValue(3);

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

		const { result } = renderHook(() => useSaveAnnotation(), { wrapper });

		let abortFn: (() => void) | undefined;

		act(() => {
			abortFn = result.current.saveAnnotation(mockParam);
		});

		// 保存開始時の状態
		expect(result.current.isSaving).toBe(true);
		expect(result.current.isAnnotationSaved).toBeUndefined();
		expect(result.current.message).toBeUndefined();

		// API呼び出しの確認
		expect(mockPutCategoriesById).toHaveBeenCalledWith(
			"ADC",
			"test-dataset",
			mockParam,
			expect.any(AbortSignal),
		);

		// 成功後の状態確認
		await waitFor(() => {
			expect(result.current.isSaving).toBe(false);
		});

		expect(result.current.isAnnotationSaved).toBe(true);
		expect(result.current.message).toBe(
			"Annotation saved successfully. Updated 3 rows.",
		);
		// 保存成功時に setDatasetDefect が呼ばれること
		expect(setDatasetDefect).toHaveBeenCalledTimes(1);
		expect(typeof abortFn).toBe("function");
	});

	test("saveAnnotation: HTTPError発生時", async () => {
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
		mockPutCategoriesById.mockRejectedValue(httpError);

		const { result } = renderHook(() => useSaveAnnotation(), { wrapper });

		act(() => {
			result.current.saveAnnotation(mockParam);
		});

		// エラー後の状態確認
		await waitFor(() => {
			expect(result.current.isSaving).toBe(false);
		});

		expect(result.current.isAnnotationSaved).toBe(false);
		await waitFor(() => {
			expect(result.current.message).toBe("Error message 1");
		});
	});
});
