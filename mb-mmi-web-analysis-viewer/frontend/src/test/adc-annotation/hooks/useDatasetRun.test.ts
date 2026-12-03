import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { HTTPError } from "ky";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as postDatasetRun from "~/features/adc-annotation/api/postDatasetRun";
import * as useDataset from "~/features/adc-annotation/hooks/useDataset";
import * as useDatasetDefectModule from "~/features/adc-annotation/hooks/useDatasetDefect";
import { useDatasetRun } from "~/features/adc-annotation/hooks/useDatasetRun";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

const postDatasetRunSpy = vi.spyOn(postDatasetRun, "postDatasetRun");
vi.spyOn(useDataset, "useDataset").mockImplementation(() => ({
	datasetName: "test-dataset",
	datasetType: "ADC",
	setDatasetName: vi.fn(),
	setDatasetType: vi.fn(),
}));

const setDatasetDefect = vi.fn();
vi.spyOn(useDatasetDefectModule, "useDatasetDefect").mockReturnValue({
	total: 0,
	defectList: [],
	sort: [],
	filter: undefined,
	pagination: { pageSize: 10000, page: 0 },
	setPagination: vi.fn(),
	setSort: vi.fn(),
	setFilter: vi.fn(),
	setDatasetDefect,
});

describe("useDatasetRun", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		postDatasetRunSpy.mockReset();
	});

	test("初期状態: runStateがNOT_STARTED", () => {
		// Arrange

		// Act
		const { result } = renderHook(() => useDatasetRun(), { wrapper });

		// Assert
		expect(result.current.runState).toBe("NOT_STARTED");
		expect(result.current.message).toBeUndefined();
	});

	test("runDataset: 成功時にrunStateがSUCCESSになる", async () => {
		// Arrange
		let resolveRun: (() => void) | undefined;
		postDatasetRunSpy.mockImplementation(
			() =>
				new Promise((resolve) => {
					resolveRun = () => resolve({ success: true });
				}),
		);
		const { result } = renderHook(() => useDatasetRun(), {
			wrapper,
		});

		// Act
		act(() => {
			result.current.runDataset();
		});

		// Assert
		expect(result.current.runState).toBe("IN_PROGRESS");
		expect(result.current.message).toBeUndefined();
		expect(postDatasetRunSpy).toHaveBeenCalledWith(
			"test-dataset",
			undefined,
			expect.any(AbortSignal),
		);

		// Act
		act(() => {
			resolveRun?.();
		});

		// Assert
		await waitFor(() => {
			expect(result.current.runState).toBe("SUCCESS");
		});
		expect(result.current.message).toBe(
			`Dataset "test-dataset" run successfully.`,
		);
		expect(setDatasetDefect).toHaveBeenCalledTimes(1);
	});

	test("runDataset: adcModel指定時に成功メッセージが変わる", async () => {
		// Arrange
		postDatasetRunSpy.mockResolvedValue({ success: true });
		const { result } = renderHook(() => useDatasetRun(), {
			wrapper,
		});

		// Act
		act(() => {
			result.current.runDataset("test-model");
		});

		// Assert
		expect(postDatasetRunSpy).toHaveBeenCalledWith(
			"test-dataset",
			"test-model",
			expect.any(AbortSignal),
		);
		await waitFor(() => {
			expect(result.current.runState).toBe("SUCCESS");
		});
		expect(result.current.message).toBe(
			`Dataset "test-dataset" Model "test-model" run successfully.`,
		);
		expect(setDatasetDefect).toHaveBeenCalledTimes(1);
	});

	test("resetRun: runStateとmessageが初期化される", async () => {
		// Arrange
		postDatasetRunSpy.mockResolvedValue({ success: true });
		const { result } = renderHook(() => useDatasetRun(), {
			wrapper,
		});
		act(() => {
			result.current.runDataset();
		});
		await waitFor(() => {
			expect(result.current.runState).toBe("SUCCESS");
		});

		// Act
		act(() => {
			result.current.resetRun();
		});

		// Assert
		expect(result.current.runState).toBe("NOT_STARTED");
		expect(result.current.message).toBeUndefined();
	});

	test("runDataset: abort時は失敗状態にならない", async () => {
		// Arrange
		postDatasetRunSpy.mockImplementation(
			() =>
				new Promise((_, reject) => {
					const error = new Error("The operation was aborted");
					error.name = "AbortError";
					setTimeout(() => reject(error), 0);
				}),
		);
		const { result } = renderHook(() => useDatasetRun(), { wrapper });

		// Act
		let abortFn: (() => void) | undefined;
		act(() => {
			abortFn = result.current.runDataset();
		});
		act(() => {
			abortFn?.();
		});

		// Assert
		await waitFor(() => {
			expect(result.current.runState).toBe("NOT_STARTED");
		});
		expect(result.current.message).toBeUndefined();
		expect(setDatasetDefect).not.toHaveBeenCalled();
	});

	test("runDataset: HTTPError時にrunStateがFAILUREになる", async () => {
		// Arrange
		const mockResponse = new Response(
			JSON.stringify({ error: "Error message 1" }),
			{ status: 400 },
		);
		const request = new Request("http://test");
		const httpError = new HTTPError(mockResponse, request, {
			method: "POST",
			retry: { limit: 0 },
			prefixUrl: "",
			onDownloadProgress: undefined,
		});
		postDatasetRunSpy.mockRejectedValue(httpError);
		const { result } = renderHook(() => useDatasetRun(), {
			wrapper,
		});

		// Act
		act(() => {
			result.current.runDataset();
		});

		// Assert
		await waitFor(() => {
			expect(result.current.runState).toBe("FAILURE");
		});
		expect(result.current.message).toBe("Error message 1");
	});

	test("再レンダーしても状態が保持される", async () => {
		// Arrange
		postDatasetRunSpy.mockResolvedValue({ success: true });
		const { result, rerender } = renderHook(() => useDatasetRun(), {
			wrapper,
		});
		act(() => {
			result.current.runDataset();
		});
		await waitFor(() => {
			expect(result.current.runState).toBe("SUCCESS");
		});

		// Act
		rerender();

		// Assert
		expect(result.current.runState).toBe("SUCCESS");
		expect(result.current.message).toBe(
			`Dataset "test-dataset" run successfully.`,
		);
	});
});
