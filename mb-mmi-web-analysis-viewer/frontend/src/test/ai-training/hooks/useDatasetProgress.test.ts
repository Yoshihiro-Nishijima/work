import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import * as cancelDatasetCreationModule from "~/features/ai-training/api/cancelDatasetCreation";
import * as getDatasetProgressModule from "~/features/ai-training/api/getDatasetProgress";
import type { DatasetProgressMetadata } from "~/features/ai-training/api/getDatasetProgress";
import { useDatasetProgress } from "~/features/ai-training/hooks/useDatasetProgress";
import * as extractApiErrorMessageModule from "~/lib/extractApiErrorMessage";
import type { ApiErrorInfo } from "~/lib/extractApiErrorMessage";

const getDatasetProgressSpy = vi.spyOn(
	getDatasetProgressModule,
	"getDatasetProgress",
);
const cancelDatasetCreationSpy = vi.spyOn(
	cancelDatasetCreationModule,
	"cancelDatasetCreation",
);
const extractApiErrorInfoSpy = vi.spyOn(
	extractApiErrorMessageModule,
	"extractApiErrorInfo",
);

describe("useDatasetProgress", () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.clearAllMocks();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	test("初期状態", () => {
		const { result } = renderHook(() => useDatasetProgress());
		expect(result.current.progress).toBe(0);
	});

	test("progress が進み COMPLETED で success コールバック", async () => {
		// 2回目で COMPLETED
		const responses: {
			progress: number;
			status: getDatasetProgressModule.DatasetProgressStatus;
		}[] = [
			{ progress: 10, status: "PROCESSING" },
			{ progress: 100, status: "COMPLETED" },
		];
		let idx = 0;
		getDatasetProgressSpy.mockImplementation(async () => {
			const res = responses[idx];
			idx += 1;
			return res;
		});
		const onStatusChange = vi.fn();
		const { result } = renderHook(() => useDatasetProgress());
		act(() => {
			result.current.startPolling("id1", 50, onStatusChange);
		});
		// 1回目実行
		await act(async () => {});
		expect(result.current.progress).toBe(10);
		// 次ループを進める
		await act(async () => {
			vi.advanceTimersByTime(60);
		});
		expect(result.current.progress).toBe(100);
		expect(onStatusChange).toHaveBeenLastCalledWith("success");
		// 成功後は追加呼び出し無し
		expect(getDatasetProgressSpy).toHaveBeenCalledTimes(2);
	});

	test("status=FAILED で error コールバック、停止", async () => {
		getDatasetProgressSpy.mockResolvedValue({ progress: 30, status: "FAILED" });
		const onStatusChange = vi.fn();
		const { result } = renderHook(() => useDatasetProgress());
		act(() => {
			result.current.startPolling("idf", 10, onStatusChange);
		});
		await act(async () => {});
		expect(onStatusChange).toHaveBeenCalledWith("error", {
			apiError: { aborted: false, message: "" },
		});
		// FAILED で止まる
		vi.advanceTimersByTime(50);
		expect(getDatasetProgressSpy).toHaveBeenCalledTimes(1);
	});

	test("status=CANCELED で cancelled コールバック、停止", async () => {
		getDatasetProgressSpy.mockResolvedValue({
			progress: 30,
			status: "CANCELED",
		});
		const onStatusChange = vi.fn();
		const { result } = renderHook(() => useDatasetProgress());
		act(() => {
			result.current.startPolling("idc", 10, onStatusChange);
		});
		await act(async () => {});
		expect(onStatusChange).toHaveBeenCalledWith("cancelled");
		vi.advanceTimersByTime(50);
		expect(getDatasetProgressSpy).toHaveBeenCalledTimes(1);
	});

	test("getDatasetProgress 例外 -> extractApiErrorInfo 経由で error コールバック", async () => {
		const apiErr: ApiErrorInfo = { aborted: false, message: "api failed" };
		getDatasetProgressSpy.mockRejectedValue(new Error("x"));
		extractApiErrorInfoSpy.mockResolvedValue(apiErr);
		const onStatusChange = vi.fn();
		const { result } = renderHook(() => useDatasetProgress());
		act(() => {
			result.current.startPolling("ide", 10, onStatusChange);
		});
		await act(async () => {});
		expect(onStatusChange).toHaveBeenCalledWith("error", { apiError: apiErr });
		expect(getDatasetProgressSpy).toHaveBeenCalledTimes(1);
	});

	test("cancel API成功で statusCallback 呼び出しなし", async () => {
		getDatasetProgressSpy.mockResolvedValue({
			progress: 0,
			status: "PROCESSING",
		});
		cancelDatasetCreationSpy.mockResolvedValue(undefined);
		const onStatusChange = vi.fn();
		const { result } = renderHook(() => useDatasetProgress());
		act(() => {
			result.current.startPolling("idcancel", 100, onStatusChange);
		});
		await act(async () => {});
		await act(async () => {
			await result.current.cancel("idcancel");
		});
		expect(cancelDatasetCreationSpy).toHaveBeenCalledWith("idcancel");
		expect(onStatusChange).not.toHaveBeenCalledWith(
			"creating",
			expect.anything(),
		);
	});

	test("cancel 失敗で creating コールバック (apiError)", async () => {
		getDatasetProgressSpy.mockResolvedValue({
			progress: 20,
			status: "PROCESSING",
		});
		const apiErr: ApiErrorInfo = { aborted: false, message: "denied" };
		cancelDatasetCreationSpy.mockRejectedValue(new Error("denied"));
		extractApiErrorInfoSpy.mockResolvedValue(apiErr);
		const onStatusChange = vi.fn();
		const { result } = renderHook(() => useDatasetProgress());
		act(() => {
			result.current.startPolling("idcancel2", 100, onStatusChange);
		});
		await act(async () => {});
		await act(async () => {
			await result.current.cancel("idcancel2");
		});
		expect(onStatusChange).toHaveBeenCalledWith("creating", {
			apiError: apiErr,
		});
	});

	test("reset で progress=0 & ポーリング停止 (後続呼び出し無し)", async () => {
		// PROCESSING を返して次サイクルを予定
		getDatasetProgressSpy.mockResolvedValue({
			progress: 55,
			status: "PROCESSING",
		});
		const onStatusChange = vi.fn();
		const { result } = renderHook(() => useDatasetProgress());
		act(() => {
			result.current.startPolling("idr", 30, onStatusChange);
		});
		await act(async () => {});
		expect(result.current.progress).toBe(55);
		act(() => {
			result.current.reset();
		});
		expect(result.current.progress).toBe(0);
		vi.advanceTimersByTime(100);
		// reset で停止しているので追加呼び出し無し
		expect(getDatasetProgressSpy).toHaveBeenCalledTimes(1);
	});

	test("clamp 動作: 120 -> 100 に丸め", async () => {
		getDatasetProgressSpy.mockResolvedValue({
			progress: 120,
			status: "PROCESSING",
		});
		const { result } = renderHook(() => useDatasetProgress());
		act(() => {
			result.current.startPolling("idClamp", 10);
		});
		await act(async () => {});
		expect(result.current.progress).toBe(100);
	});

	test("clamp 動作: -5 -> 0 に丸め", async () => {
		getDatasetProgressSpy.mockResolvedValue({
			progress: -5,
			status: "PROCESSING",
		});
		const { result } = renderHook(() => useDatasetProgress());
		act(() => {
			result.current.startPolling("idClampNeg", 10);
		});
		await act(async () => {});
		expect(result.current.progress).toBe(0);
	});

	describe("getErrorMessage", () => {
		test("SOURCE_NOT_FOUND: Dataset の場合", async () => {
			const metadata: DatasetProgressMetadata = {
				dataset_name: "TestDataset",
			};
			getDatasetProgressSpy.mockResolvedValue({
				progress: 0,
				status: "FAILED",
				error_code: "SOURCE_NOT_FOUND",
				source_type: "Dataset",
				metadata,
			});
			const onStatusChange = vi.fn();
			const { result } = renderHook(() => useDatasetProgress());
			act(() => {
				result.current.startPolling("id1", 10, onStatusChange);
			});
			await act(async () => {});
			expect(onStatusChange).toHaveBeenCalledWith("error", {
				apiError: {
					aborted: false,
					message:
						'"TestDataset" is not found, it might be deleted after selection. Please confirm the existence of "TestDataset".',
				},
			});
		});

		test("SOURCE_NOT_FOUND: Result の場合", async () => {
			const metadata: DatasetProgressMetadata = {
				recipe_name: "TestRecipe",
				execution_date: 1700000000000,
			};
			getDatasetProgressSpy.mockResolvedValue({
				progress: 0,
				status: "FAILED",
				error_code: "SOURCE_NOT_FOUND",
				source_type: "Result",
				metadata,
			});
			const onStatusChange = vi.fn();
			const { result } = renderHook(() => useDatasetProgress());
			act(() => {
				result.current.startPolling("id2", 10, onStatusChange);
			});
			await act(async () => {});
			const call = onStatusChange.mock.calls[0];
			expect(call[0]).toBe("error");
			expect(call[1]?.apiError?.message).toContain("TestRecipe");
			expect(call[1]?.apiError?.message).toContain("is not found");
		});

		test("SOURCE_IN_DELETION_QUEUE: Dataset の場合", async () => {
			const metadata: DatasetProgressMetadata = {
				dataset_name: "DatasetToDelete",
			};
			getDatasetProgressSpy.mockResolvedValue({
				progress: 0,
				status: "FAILED",
				error_code: "SOURCE_IN_DELETION_QUEUE",
				source_type: "Dataset",
				metadata,
			});
			const onStatusChange = vi.fn();
			const { result } = renderHook(() => useDatasetProgress());
			act(() => {
				result.current.startPolling("id3", 10, onStatusChange);
			});
			await act(async () => {});
			expect(onStatusChange).toHaveBeenCalledWith("error", {
				apiError: {
					aborted: false,
					message:
						'"DatasetToDelete" will be deleted. Please remove "DatasetToDelete" from the deletion queue.',
				},
			});
		});

		test("SOURCE_DELETED_DURING_CREATION: Dataset の場合", async () => {
			const metadata: DatasetProgressMetadata = {
				dataset_name: "DeletedDataset",
				file_name: "image001.png",
			};
			getDatasetProgressSpy.mockResolvedValue({
				progress: 50,
				status: "FAILED",
				error_code: "SOURCE_DELETED_DURING_CREATION",
				source_type: "Dataset",
				metadata,
			});
			const onStatusChange = vi.fn();
			const { result } = renderHook(() => useDatasetProgress());
			act(() => {
				result.current.startPolling("id4", 10, onStatusChange);
			});
			await act(async () => {});
			expect(onStatusChange).toHaveBeenCalledWith("error", {
				apiError: {
					aborted: false,
					message:
						'"image001.png" is not found in "DeletedDataset". "DeletedDataset" might be deleted during dataset creation. Please confirm the existence of "DeletedDataset".',
				},
			});
		});

		test("SOURCE_DELETED_DURING_CREATION: file_name がない場合", async () => {
			const metadata: DatasetProgressMetadata = {
				dataset_name: "SomeDataset",
			};
			getDatasetProgressSpy.mockResolvedValue({
				progress: 50,
				status: "FAILED",
				error_code: "SOURCE_DELETED_DURING_CREATION",
				source_type: "Dataset",
				metadata,
			});
			const onStatusChange = vi.fn();
			const { result } = renderHook(() => useDatasetProgress());
			act(() => {
				result.current.startPolling("id5", 10, onStatusChange);
			});
			await act(async () => {});
			const call = onStatusChange.mock.calls[0];
			expect(call[1]?.apiError?.message).toContain("Unknown file");
			expect(call[1]?.apiError?.message).toContain("SomeDataset");
		});

		test("OTHER: 空文字を返す", async () => {
			getDatasetProgressSpy.mockResolvedValue({
				progress: 0,
				status: "FAILED",
				error_code: "OTHER",
			});
			const onStatusChange = vi.fn();
			const { result } = renderHook(() => useDatasetProgress());
			act(() => {
				result.current.startPolling("id6", 10, onStatusChange);
			});
			await act(async () => {});
			expect(onStatusChange).toHaveBeenCalledWith("error", {
				apiError: {
					aborted: false,
					message: "",
				},
			});
		});

		test("error_code が undefined の場合: 空文字を返す", async () => {
			getDatasetProgressSpy.mockResolvedValue({
				progress: 0,
				status: "FAILED",
			});
			const onStatusChange = vi.fn();
			const { result } = renderHook(() => useDatasetProgress());
			act(() => {
				result.current.startPolling("id7", 10, onStatusChange);
			});
			await act(async () => {});
			expect(onStatusChange).toHaveBeenCalledWith("error", {
				apiError: {
					aborted: false,
					message: "",
				},
			});
		});

		test("SCHEMA_INCOMPATIBLE: metadata.message を優先", async () => {
			const metadata: DatasetProgressMetadata = {
				message: "Custom schema mismatch",
			};
			getDatasetProgressSpy.mockResolvedValue({
				progress: 0,
				status: "FAILED",
				error_code: "SCHEMA_INCOMPATIBLE",
				metadata,
			});
			const onStatusChange = vi.fn();
			const { result } = renderHook(() => useDatasetProgress());
			act(() => {
				result.current.startPolling("idSchema1", 10, onStatusChange);
			});
			await act(async () => {});
			expect(onStatusChange).toHaveBeenCalledWith("error", {
				apiError: {
					aborted: false,
					message: "Custom schema mismatch",
				},
			});
		});

		test("SCHEMA_INCOMPATIBLE: message なしは既定文言", async () => {
			getDatasetProgressSpy.mockResolvedValue({
				progress: 0,
				status: "FAILED",
				error_code: "SCHEMA_INCOMPATIBLE",
				metadata: {},
			});
			const onStatusChange = vi.fn();
			const { result } = renderHook(() => useDatasetProgress());
			act(() => {
				result.current.startPolling("idSchema2", 10, onStatusChange);
			});
			await act(async () => {});
			expect(onStatusChange).toHaveBeenCalledWith("error", {
				apiError: {
					aborted: false,
					message:
						"Merge aborted due to schema incompatibility between datasets.",
				},
			});
		});

		test("Result: recipe_name のみで execution_date がない場合は空文字", async () => {
			const metadata: DatasetProgressMetadata = {
				recipe_name: "TestRecipe",
			};
			getDatasetProgressSpy.mockResolvedValue({
				progress: 0,
				status: "FAILED",
				error_code: "SOURCE_NOT_FOUND",
				source_type: "Result",
				metadata,
			});
			const onStatusChange = vi.fn();
			const { result } = renderHook(() => useDatasetProgress());
			act(() => {
				result.current.startPolling("id8", 10, onStatusChange);
			});
			await act(async () => {});
			const call = onStatusChange.mock.calls[0];
			expect(call[1]?.apiError?.message).toContain('""');
		});
	});
});
