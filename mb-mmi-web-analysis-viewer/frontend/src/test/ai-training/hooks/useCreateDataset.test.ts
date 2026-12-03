import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import * as CreateDatasetApi from "~/features/ai-training/api/createDataset";
import { useCreateDataset } from "~/features/ai-training/hooks/useCreateDataset";
import type { UseSourceList } from "~/features/ai-training/hooks/useSourceList";
import * as UseSourceListModule from "~/features/ai-training/hooks/useSourceList";
import type { Result as JobResult } from "~/features/ai-training/types";
import * as useCreateDatasetParamModule from "../../../features/ai-training/hooks/useCreateDatasetParam";
import * as useDatasetProgressModule from "../../../features/ai-training/hooks/useDatasetProgress";

const useSourceListSpy = vi.spyOn(UseSourceListModule, "useSourceList");
const createDatasetSpy = vi.spyOn(CreateDatasetApi, "createDataset");
const useCreateDatasetParamSpy = vi.spyOn(
	useCreateDatasetParamModule,
	"useCreateDatasetParam",
);
const useDatasetProgressSpy = vi.spyOn(
	useDatasetProgressModule,
	"useDatasetProgress",
);

const makeResult = (
	name: string,
	executionDate: number,
	jobType: JobResult["jobType"],
): JobResult => ({
	name,
	toolData: "",
	status: 0,
	processTime: 0,
	executionDate,
	reExecuted: 0,
	class: "",
	idw: "",
	idp: "",
	recipe: "",
	port: "",
	slotNo: 0,
	lotID: "",
	processID: "",
	jobType,
	operator: "",
	comment: "",
	imageNum: 0,
	error: "",
	diskSize: 0,
	isLocked: 0,
});

const mockUseSourceList: UseSourceList = {
	removeSource: vi.fn(),
	removeAll: vi.fn(),
	moveUp: vi.fn(),
	moveDown: vi.fn(),
	message: undefined,
	lastAddSeq: 0,
	lastAddStatus: undefined,
	selectedSource: undefined,
	setSelectedSource: vi.fn(),
	addResultSource: vi.fn(),
	addDatasetSource: vi.fn(),
	replaceSources: vi.fn(),
	addable: true,
};
useSourceListSpy.mockReturnValue(mockUseSourceList);

const mockUseDatasetProgressAndCancel = {
	progress: 0,
	startPolling: vi.fn(),
	stopPolling: vi.fn(),
	cancel: vi.fn(),
	reset: vi.fn(),
};
useDatasetProgressSpy.mockReturnValue(mockUseDatasetProgressAndCancel);

const baseUseCreateDatasetParamMock = () => ({
	datasetType: "ADC",
	setDatasetType: vi.fn(),
	resetDatasetType: vi.fn(),
	datasetName: "Dataset Name",
	setDatasetName: vi.fn(),
	resetDatasetName: vi.fn(),
	sourceList: [
		{
			id: 1,
			sourceType: "Result" as const,
			result: makeResult("resA", 1, "D2D"),
		},
		{
			id: 2,
			sourceType: "Dataset" as const,
			dataset: {
				datasetName: "dsB",
				createdDate: 2,
				lastModifiedDate: 2,
				datasetType: "ADC" as const,
			},
		},
	],
	setSourceList: vi.fn(),
});
useCreateDatasetParamSpy.mockReturnValue(baseUseCreateDatasetParamMock());

describe("useCreateDataset", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		useSourceListSpy.mockReturnValue(mockUseSourceList);
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	describe("通常フロー", () => {
		test("初期状態", () => {
			const { result } = renderHook(() => useCreateDataset());
			expect(result.current.status).toBe("idle");
			expect(result.current.isSubmitting).toBe(false);
			expect(result.current.isCreating).toBe(false);
			expect(result.current.isCancelling).toBe(false);
			expect(result.current.isCancelled).toBe(false);
			expect(result.current.isSuccess).toBe(false);
			expect(result.current.isError).toBe(false);
			expect(result.current.progress).toBe(0);
		});
		test("idle -> submitting の中間状態を検証", async () => {
			createDatasetSpy.mockImplementation(
				() =>
					new Promise<{ datasetId: string }>(() => {
						/* never resolve */
					}),
			);
			const { result } = renderHook(() => useCreateDataset());
			// submit は useCreateDatasetParam から datasetName/datasetType を参照するため
			// モックの返り値に目的の値をセットしてから呼び出す
			const paramsMock1 = baseUseCreateDatasetParamMock();
			paramsMock1.datasetName = "dsName";
			paramsMock1.datasetType = "ADC" as const;
			useCreateDatasetParamSpy.mockReturnValue(paramsMock1);
			act(() => {
				void result.current.submit();
			});
			expect(result.current.isSubmitting).toBe(true);
		});

		test("submitting -> creating -> success (progressでCOMPLETED)", async () => {
			createDatasetSpy.mockResolvedValue({ datasetId: "new-id" });
			const { result } = renderHook(() => useCreateDataset());

			// creatingに遷移
			await act(async () => {
				const paramsMock2 = baseUseCreateDatasetParamMock();
				paramsMock2.datasetName = "dsName";
				paramsMock2.datasetType = "ADC" as const;
				useCreateDatasetParamSpy.mockReturnValue(paramsMock2);
				await result.current.submit();
			});
			expect(result.current.isCreating).toBe(true);
			expect(createDatasetSpy).toHaveBeenCalledTimes(1);

			// createDataset APIの呼び出し
			const [payload] = createDatasetSpy.mock.calls[0];
			expect(payload).toMatchObject({
				datasetName: "dsName",
				datasetType: "ADC",
				sources: [
					{ source_type: "Result", resultName: "resA" },
					{ source_type: "Dataset", datasetName: "dsB", datasetType: "ADC" },
				],
			});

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
			expect(result.current.message).toBe("Dataset created successfully");
		});
	});

	describe("キャンセルフロー", () => {
		test("submit -> creating -> cancelling -> cancelled", async () => {
			createDatasetSpy.mockResolvedValue({ datasetId: "cancel-id" });

			// creatingに遷移
			const { result } = renderHook(() => useCreateDataset());
			await act(async () => {
				const paramsMock3 = baseUseCreateDatasetParamMock();
				paramsMock3.datasetName = "dsName";
				paramsMock3.datasetType = "ADC" as const;
				useCreateDatasetParamSpy.mockReturnValue(paramsMock3);
				await result.current.submit();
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
			expect(result.current.message).toBe("Dataset creation cancelled");
		});
	});

	describe("エラー遷移", () => {
		test("submit 失敗(一般エラー) -> error", async () => {
			createDatasetSpy.mockRejectedValue(new Error("boom"));
			const { result } = renderHook(() => useCreateDataset());

			await act(async () => {
				const paramsMock4 = baseUseCreateDatasetParamMock();
				paramsMock4.datasetName = "dsName";
				paramsMock4.datasetType = "ADC" as const;
				useCreateDatasetParamSpy.mockReturnValue(paramsMock4);
				await result.current.submit();
			});
			// errorに遷移
			expect(result.current.isError).toBe(true);
			expect(result.current.message).toContain("boom");
			expect(mockUseDatasetProgressAndCancel.stopPolling).toHaveBeenCalled();
		});

		test("submit -> creating -> error (progressがFAILED)", async () => {
			createDatasetSpy.mockResolvedValue({ datasetId: "err-id" });
			const { result } = renderHook(() => useCreateDataset());
			await act(async () => {
				const paramsMock5 = baseUseCreateDatasetParamMock();
				paramsMock5.datasetName = "dsName";
				paramsMock5.datasetType = "ADC" as const;
				useCreateDatasetParamSpy.mockReturnValue(paramsMock5);
				await result.current.submit();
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
			expect(result.current.message).toContain("Dataset creation failed");
		});

		test("cancelling -> error (キャンセルAPI失敗)", async () => {
			createDatasetSpy.mockResolvedValue({ datasetId: "cid" });
			const { result } = renderHook(() => useCreateDataset());
			await act(async () => {
				const paramsMock7 = baseUseCreateDatasetParamMock();
				paramsMock7.datasetName = "dsName";
				paramsMock7.datasetType = "ADC" as const;
				useCreateDatasetParamSpy.mockReturnValue(paramsMock7);
				await result.current.submit();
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
		test("success から再 submit 可能", async () => {
			createDatasetSpy.mockResolvedValueOnce({ datasetId: "s1" });
			const { result } = renderHook(() => useCreateDataset());
			await act(async () => {
				const paramsMock8 = baseUseCreateDatasetParamMock();
				paramsMock8.datasetName = "ds1";
				paramsMock8.datasetType = "ADC" as const;
				useCreateDatasetParamSpy.mockReturnValue(paramsMock8);
				await result.current.submit();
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
			createDatasetSpy.mockResolvedValueOnce({ datasetId: "s2" });

			await act(async () => {
				const paramsMock9 = baseUseCreateDatasetParamMock();
				paramsMock9.datasetName = "ds2";
				paramsMock9.datasetType = "ADC" as const;
				useCreateDatasetParamSpy.mockReturnValue(paramsMock9);
				await result.current.submit();
			});
			expect(createDatasetSpy).toHaveBeenCalledTimes(2);
			expect(mockUseDatasetProgressAndCancel.stopPolling).toHaveBeenCalledTimes(
				2,
			);
			expect(
				mockUseDatasetProgressAndCancel.startPolling,
			).toHaveBeenCalledTimes(2);
		});

		test("cancelled から再 submit 可能", async () => {
			createDatasetSpy.mockResolvedValueOnce({ datasetId: "k1" });
			const { result } = renderHook(() => useCreateDataset());
			await act(async () => {
				const paramsMock10 = baseUseCreateDatasetParamMock();
				paramsMock10.datasetName = "dsC";
				paramsMock10.datasetType = "ADC" as const;
				useCreateDatasetParamSpy.mockReturnValue(paramsMock10);
				await result.current.submit();
			});
			// startPolling に渡されたコールバック(onStatusChange)を直接呼び出し
			const onStatusChange =
				mockUseDatasetProgressAndCancel.startPolling.mock.calls[0][2];
			await act(async () => {
				onStatusChange("cancelled");
			});
			expect(result.current.isCancelled).toBe(true);

			createDatasetSpy.mockResolvedValueOnce({ datasetId: "k2" });
			await act(async () => {
				const paramsMock11 = baseUseCreateDatasetParamMock();
				paramsMock11.datasetName = "dsC2";
				paramsMock11.datasetType = "ADC" as const;
				useCreateDatasetParamSpy.mockReturnValue(paramsMock11);
				await result.current.submit();
			});
			expect(createDatasetSpy).toHaveBeenCalledTimes(2);
			expect(mockUseDatasetProgressAndCancel.stopPolling).toHaveBeenCalledTimes(
				2,
			);
			expect(
				mockUseDatasetProgressAndCancel.startPolling,
			).toHaveBeenCalledTimes(2);
		});

		test("error から再 submit 可能", async () => {
			createDatasetSpy.mockRejectedValueOnce(new Error("boom1"));
			const { result } = renderHook(() => useCreateDataset());
			await act(async () => {
				const paramsMock12 = baseUseCreateDatasetParamMock();
				paramsMock12.datasetName = "err1";
				paramsMock12.datasetType = "ADC" as const;
				useCreateDatasetParamSpy.mockReturnValue(paramsMock12);
				await result.current.submit();
			});

			expect(result.current.isError).toBe(true);
			createDatasetSpy.mockResolvedValueOnce({ datasetId: "ok2" });

			await act(async () => {
				const paramsMock13 = baseUseCreateDatasetParamMock();
				paramsMock13.datasetName = "ok2";
				paramsMock13.datasetType = "ADC" as const;
				useCreateDatasetParamSpy.mockReturnValue(paramsMock13);
				await result.current.submit();
			});
			expect(createDatasetSpy).toHaveBeenCalledTimes(2);
			expect(mockUseDatasetProgressAndCancel.stopPolling).toHaveBeenCalledTimes(
				2,
			);
			expect(
				mockUseDatasetProgressAndCancel.startPolling,
			).toHaveBeenCalledTimes(1);
		});
	});
});
