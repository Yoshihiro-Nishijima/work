import { act, renderHook } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import * as deleteDataset from "~/features/ai-training/api/deleteDataset";
import { useDeleteDataset } from "~/features/ai-training/hooks/useDeleteDataset";

const deleteSpy = vi.spyOn(deleteDataset, "deleteDataset");

const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

describe("useDeleteDataset", () => {
	afterEach(() => {
		vi.clearAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("初期状態", () => {
		const { result } = renderHook(() => useDeleteDataset());
		expect(result.current.isDeleted).toBeUndefined();
	});

	test("成功時: isDeleted true", async () => {
		deleteSpy.mockResolvedValueOnce({ ok: true });
		const { result } = renderHook(() => useDeleteDataset());

		const abortFn = result.current.deleteByName("ADC", "dataset-A");
		await act(async () => {
			await flush();
		});
		expect(result.current.isDeleted).toBe(true);
		abortFn();
	});

	test("失敗時: isDeleted false", async () => {
		deleteSpy.mockRejectedValueOnce(new Error("fail"));
		const { result } = renderHook(() => useDeleteDataset());
		result.current.deleteByName("ADC", "dataset-B");
		await act(async () => {
			await flush();
		});
		expect(result.current.isDeleted).toBe(false);
	});

	test("resetDeleted で isDeleted を undefined に戻す", async () => {
		deleteSpy.mockResolvedValueOnce({});
		const { result } = renderHook(() => useDeleteDataset());
		result.current.deleteByName("ADC", "dataset-D");
		await act(async () => {
			await flush();
		});
		expect(result.current.isDeleted).toBe(true);
		act(() => {
			result.current.resetDeleted();
		});
		expect(result.current.isDeleted).toBeUndefined();
	});
});
