import { act, renderHook } from "@testing-library/react";
import { afterAll, beforeEach, describe, expect, test, vi } from "vitest";
import * as CopyDatasetApi from "~/features/ai-training/api/copyDataset";
import { useCopyDataset } from "~/features/ai-training/hooks/useCopyDataset";
import * as useDatasetProgressModule from "../../../features/ai-training/hooks/useDatasetProgress";

const copyDatasetSpy = vi.spyOn(CopyDatasetApi, "copyDataset");
const useDatasetProgressSpy = vi.spyOn(
	useDatasetProgressModule,
	"useDatasetProgress",
);

const mockUseDatasetProgressAndCancel = {
	progress: 0,
	startPolling: vi.fn(),
	stopPolling: vi.fn(),
	cancel: vi.fn(),
	reset: vi.fn(),
};
useDatasetProgressSpy.mockReturnValue(mockUseDatasetProgressAndCancel);

describe("useCopyDataset", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		useDatasetProgressSpy.mockReturnValue(mockUseDatasetProgressAndCancel);
	});

	afterAll(() => {
		vi.restoreAllMocks();
	});

	describe("初期状態", () => {
		test("初期状態", () => {
			const { result } = renderHook(() => useCopyDataset());
			expect(result.current.status).toBe("idle");
			expect(result.current.isSubmitting).toBe(false);
			expect(result.current.isCreating).toBe(false);
			expect(result.current.isCancelling).toBe(false);
			expect(result.current.isCancelled).toBe(false);
			expect(result.current.isSuccess).toBe(false);
			expect(result.current.isError).toBe(false);
			expect(result.current.progress).toBe(0);
			expect(result.current.sourceDatasetName).toBe("");
			expect(result.current.destinationDatasetName).toBe("");
			expect(result.current.sourceDatasetType).toBeUndefined();
			expect(result.current.message).toBeUndefined();
			expect(result.current.copiedDatasetId).toBeUndefined();
		});
	});

	describe("通常フロー", () => {
		test("idle -> submitting の中間状態を検証", async () => {
			copyDatasetSpy.mockImplementation(
				() => new Promise<{ datasetId: string }>(() => {}),
			);
			const { result } = renderHook(() => useCopyDataset());
			act(() => {
				result.current.setSourceDatasetType("ADC");
				result.current.setSourceDatasetName("sourceDs");
				result.current.setDestinationDatasetName("destDs");
			});
			act(() => {
				void result.current.copy();
			});
			expect(result.current.isSubmitting).toBe(true);
		});

		test("submitting -> creating -> success (progressでCOMPLETED)", async () => {
			copyDatasetSpy.mockResolvedValue({ datasetId: "new-id" });
			const { result } = renderHook(() => useCopyDataset());

			// creatingに遷移
			await act(async () => {
				result.current.setSourceDatasetType("ADC");
				result.current.setSourceDatasetName("sourceDs");
				result.current.setDestinationDatasetName("destDs");
				await result.current.copy();
			});
			expect(result.current.isCreating).toBe(true);
			expect(copyDatasetSpy).toHaveBeenCalledTimes(1);

			// copyDataset APIの呼び出し
			const [sourceDatasetType, sourceName, destName] =
				copyDatasetSpy.mock.calls[0];
			expect(sourceDatasetType).toBe("ADC");
			expect(sourceName).toBe("sourceDs");
			expect(destName).toBe("destDs");

			// ポーリング停止と開始の確認
			expect(mockUseDatasetProgressAndCancel.stopPolling).toHaveBeenCalled();
			expect(mockUseDatasetProgressAndCancel.startPolling).toHaveBeenCalledWith(
				"new-id",
				undefined,
				expect.any(Function),
			);

			// startPolling に渡されたコールバック(onStatusChange)を直接呼び出し
			const onStatusChange =
				mockUseDatasetProgressAndCancel.startPolling.mock.calls[0][2];
			await act(async () => {
				onStatusChange("success");
			});

			// successに遷移
			expect(result.current.isSuccess).toBe(true);
			expect(result.current.message).toBe("Dataset copied successfully");
		});
	});

	describe("キャンセルフロー", () => {
		test("copy -> creating -> cancelling -> cancelled", async () => {
			copyDatasetSpy.mockResolvedValue({ datasetId: "cancel-id" });

			// creatingに遷移
			const { result } = renderHook(() => useCopyDataset());
			await act(async () => {
				result.current.setSourceDatasetType("ADC");
				result.current.setSourceDatasetName("sourceDs");
				result.current.setDestinationDatasetName("destDs");
				await result.current.copy();
			});
			expect(result.current.isCreating).toBe(true);

			// ポーリング停止と開始の確認
			expect(mockUseDatasetProgressAndCancel.stopPolling).toHaveBeenCalled();
			expect(mockUseDatasetProgressAndCancel.startPolling).toHaveBeenCalledWith(
				"cancel-id",
				undefined,
				expect.any(Function),
			);

			// キャンセル実行
			await act(async () => {
				await result.current.cancel();
			});

			// cancellingに遷移
			expect(result.current.isCancelling).toBe(true);
			// キャンセル実行
			expect(mockUseDatasetProgressAndCancel.cancel).toHaveBeenCalledWith(
				"cancel-id",
			);

			// startPolling に渡されたコールバック(onStatusChange)を直接呼び出し
			const onStatusChange =
				mockUseDatasetProgressAndCancel.startPolling.mock.calls[0][2];
			await act(async () => {
				onStatusChange("cancelled");
			});

			// cancelledに遷移
			expect(result.current.isCancelled).toBe(true);
			expect(result.current.message).toBe("Dataset copy cancelled");
		});
	});

	describe("エラー遷移", () => {
		test("copy 失敗(一般エラー) -> error", async () => {
			copyDatasetSpy.mockRejectedValue(new Error("boom"));
			const { result } = renderHook(() => useCopyDataset());

			await act(async () => {
				result.current.setSourceDatasetType("ADC");
				result.current.setSourceDatasetName("sourceDs");
				result.current.setDestinationDatasetName("destDs");
				await result.current.copy();
			});
			// errorに遷移
			expect(result.current.isError).toBe(true);
			expect(result.current.message).toContain("boom");
			expect(mockUseDatasetProgressAndCancel.stopPolling).toHaveBeenCalled();
		});

		test("copy -> creating -> error (progressがFAILED)", async () => {
			copyDatasetSpy.mockResolvedValue({ datasetId: "err-id" });
			const { result } = renderHook(() => useCopyDataset());
			await act(async () => {
				result.current.setSourceDatasetType("ADC");
				result.current.setSourceDatasetName("sourceDs");
				result.current.setDestinationDatasetName("destDs");
				await result.current.copy();
			});
			// ポーリング停止と開始の確認
			expect(mockUseDatasetProgressAndCancel.stopPolling).toHaveBeenCalled();
			expect(mockUseDatasetProgressAndCancel.startPolling).toHaveBeenCalledWith(
				"err-id",
				undefined,
				expect.any(Function),
			);
			// startPolling に渡されたコールバック(onStatusChange)を直接呼び出し
			const onStatusChange =
				mockUseDatasetProgressAndCancel.startPolling.mock.calls[0][2];
			await act(async () => {
				onStatusChange("error");
			});
			// errorに遷移
			expect(result.current.isError).toBe(true);
			expect(result.current.message).toContain("Dataset copy failed");
		});

		test("cancelling -> error (キャンセルAPI失敗)", async () => {
			copyDatasetSpy.mockResolvedValue({ datasetId: "cid" });
			const { result } = renderHook(() => useCopyDataset());
			await act(async () => {
				result.current.setSourceDatasetType("ADC");
				result.current.setSourceDatasetName("sourceDs");
				result.current.setDestinationDatasetName("destDs");
				await result.current.copy();
			});

			// ポーリング停止と開始の確認
			expect(mockUseDatasetProgressAndCancel.stopPolling).toHaveBeenCalled();
			expect(mockUseDatasetProgressAndCancel.startPolling).toHaveBeenCalledWith(
				"cid",
				undefined,
				expect.any(Function),
			);

			// キャンセル実行
			await act(async () => {
				await result.current.cancel();
			});
			expect(mockUseDatasetProgressAndCancel.cancel).toHaveBeenCalledWith(
				"cid",
			);
			// cancellingに遷移
			expect(result.current.isCancelling).toBe(true);

			// startPolling に渡されたコールバック(onStatusChange)を直接呼び出し
			const onStatusChange =
				mockUseDatasetProgressAndCancel.startPolling.mock.calls[0][2];
			await act(async () => {
				onStatusChange("creating", { apiError: { message: "denied" } });
			});

			// creatingに遷移
			expect(result.current.isCreating).toBe(true);
			expect(result.current.message).toBe("denied");
		});
	});

	describe("再実行", () => {
		test("success から再 copy 可能", async () => {
			copyDatasetSpy.mockResolvedValueOnce({ datasetId: "s1" });
			const { result } = renderHook(() => useCopyDataset());
			await act(async () => {
				result.current.setSourceDatasetType("ADC");
				result.current.setSourceDatasetName("sourceDs1");
				result.current.setDestinationDatasetName("destDs1");
				await result.current.copy();
			});
			// ポーリング停止と開始の確認
			expect(mockUseDatasetProgressAndCancel.stopPolling).toHaveBeenCalled();
			expect(mockUseDatasetProgressAndCancel.startPolling).toHaveBeenCalledWith(
				"s1",
				undefined,
				expect.any(Function),
			);
			// startPolling に渡されたコールバック(onStatusChange)を直接呼び出し
			const onStatusChange =
				mockUseDatasetProgressAndCancel.startPolling.mock.calls[0][2];
			await act(async () => {
				onStatusChange("success");
			});
			expect(result.current.isSuccess).toBe(true);
			copyDatasetSpy.mockResolvedValueOnce({ datasetId: "s2" });

			await act(async () => {
				result.current.setSourceDatasetType("ADC");
				result.current.setSourceDatasetName("sourceDs2");
				result.current.setDestinationDatasetName("destDs2");
				await result.current.copy();
			});
			expect(copyDatasetSpy).toHaveBeenCalledTimes(2);
			expect(mockUseDatasetProgressAndCancel.stopPolling).toHaveBeenCalledTimes(
				2,
			);
			expect(
				mockUseDatasetProgressAndCancel.startPolling,
			).toHaveBeenCalledTimes(2);
		});

		test("cancelled から再 copy 可能", async () => {
			copyDatasetSpy.mockResolvedValueOnce({ datasetId: "k1" });
			const { result } = renderHook(() => useCopyDataset());
			await act(async () => {
				result.current.setSourceDatasetType("ADC");
				result.current.setSourceDatasetName("sourceDsC");
				result.current.setDestinationDatasetName("destDsC");
				await result.current.copy();
			});
			// startPolling に渡されたコールバック(onStatusChange)を直接呼び出し
			const onStatusChange =
				mockUseDatasetProgressAndCancel.startPolling.mock.calls[0][2];
			await act(async () => {
				onStatusChange("cancelled");
			});
			expect(result.current.isCancelled).toBe(true);

			copyDatasetSpy.mockResolvedValueOnce({ datasetId: "k2" });
			await act(async () => {
				result.current.setSourceDatasetType("ADC");
				result.current.setSourceDatasetName("sourceDsC2");
				result.current.setDestinationDatasetName("destDsC2");
				await result.current.copy();
			});
			expect(copyDatasetSpy).toHaveBeenCalledTimes(2);
			expect(mockUseDatasetProgressAndCancel.stopPolling).toHaveBeenCalledTimes(
				2,
			);
			expect(
				mockUseDatasetProgressAndCancel.startPolling,
			).toHaveBeenCalledTimes(2);
		});

		test("error から再 copy 可能", async () => {
			copyDatasetSpy.mockRejectedValueOnce(new Error("boom1"));
			const { result } = renderHook(() => useCopyDataset());
			await act(async () => {
				result.current.setSourceDatasetType("ADC");
				result.current.setSourceDatasetName("sourceErr1");
				result.current.setDestinationDatasetName("destErr1");
				await result.current.copy();
			});

			expect(result.current.isError).toBe(true);
			copyDatasetSpy.mockResolvedValueOnce({ datasetId: "ok2" });

			await act(async () => {
				result.current.setSourceDatasetType("ADC");
				result.current.setSourceDatasetName("sourceOk2");
				result.current.setDestinationDatasetName("destOk2");
				await result.current.copy();
			});
			expect(copyDatasetSpy).toHaveBeenCalledTimes(2);
			expect(mockUseDatasetProgressAndCancel.stopPolling).toHaveBeenCalledTimes(
				2,
			);
			expect(
				mockUseDatasetProgressAndCancel.startPolling,
			).toHaveBeenCalledTimes(1);
		});
	});

	describe("reset", () => {
		test("reset で状態が初期化される", async () => {
			copyDatasetSpy.mockResolvedValue({ datasetId: "reset-id" });
			const { result } = renderHook(() => useCopyDataset());
			await act(async () => {
				result.current.setSourceDatasetType("ADC");
				result.current.setSourceDatasetName("source");
				result.current.setDestinationDatasetName("dest");
				await result.current.copy();
			});
			expect(result.current.isCreating).toBe(true);

			act(() => {
				result.current.reset();
			});
			expect(result.current.status).toBe("idle");
			expect(result.current.sourceDatasetName).toBe("");
			expect(result.current.sourceDatasetType).toBeUndefined();
			expect(result.current.destinationDatasetName).toBe("");
			expect(result.current.message).toBeUndefined();
			expect(result.current.copiedDatasetId).toBeUndefined();
		});
	});
});
