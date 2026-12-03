import { act, renderHook, waitFor } from "@testing-library/react";
import { Provider } from "jotai";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as getDatasetDefectApi from "~/features/adc-annotation/api/getDatasetDefect";
import * as useDataset from "~/features/adc-annotation/hooks/useDataset";
import { useDatasetDefect } from "~/features/adc-annotation/hooks/useDatasetDefect";
import type { DatasetDefect } from "~/features/adc-annotation/types";
import type { Sort } from "~/features/job-manager-info/types";

describe("useDatasetDefect", () => {
	const useDatasetSpy = vi.spyOn(useDataset, "useDataset");
	const getDatasetDefectSpy = vi.spyOn(getDatasetDefectApi, "getDatasetDefect");

	afterEach(() => {
		vi.clearAllMocks();
	});

	test("初期状態の確認: デフォルトソートは datasetId の昇順であること", () => {
		useDatasetSpy.mockReturnValue({
			datasetName: "",
			datasetType: "train",
			setDatasetName: vi.fn(),
			setDatasetType: vi.fn(),
		});

		const { result } = renderHook(() => useDatasetDefect(), {
			wrapper: Provider,
		});

		expect(result.current.sort).toHaveLength(1);
		expect(result.current.sort[0]).toStrictEqual({
			field: "datasetId",
			direction: "asc",
		});
	});

	test("初期状態の確認: defectList は空配列であること", () => {
		useDatasetSpy.mockReturnValue({
			datasetName: "",
			datasetType: "train",
			setDatasetName: vi.fn(),
			setDatasetType: vi.fn(),
		});

		const { result } = renderHook(() => useDatasetDefect(), {
			wrapper: Provider,
		});

		expect(result.current.defectList).toStrictEqual([]);
		expect(result.current.total).toBe(0);
	});

	test("初期状態の確認: pagination のデフォルト値", () => {
		useDatasetSpy.mockReturnValue({
			datasetName: "",
			datasetType: "train",
			setDatasetName: vi.fn(),
			setDatasetType: vi.fn(),
		});

		const { result } = renderHook(() => useDatasetDefect(), {
			wrapper: Provider,
		});

		expect(result.current.pagination).toStrictEqual({
			pageSize: 10000,
			page: 0,
		});
	});

	test("setDatasetDefect: datasetName が空の場合は API を呼ばない", () => {
		useDatasetSpy.mockReturnValue({
			datasetName: "",
			datasetType: "train",
			setDatasetName: vi.fn(),
			setDatasetType: vi.fn(),
		});

		const { result } = renderHook(() => useDatasetDefect(), {
			wrapper: Provider,
		});

		act(() => {
			result.current.setDatasetDefect();
		});

		expect(getDatasetDefectSpy).not.toHaveBeenCalled();
	});

	test("setDatasetDefect: API 呼び出しと結果の反映（正常系）", async () => {
		const mockDefects: DatasetDefect[] = [
			{
				datasetId: 1,
				defectClass: 1,
				abnormality: 100001,
				gray: 100,
				grayDiff: 1,
				layers: [1, 2],
				width: 10,
				height: 20,
				caughtBy: 1,
				topLeftX: 0,
				topLeftY: 0,
				bottomRightX: 10,
				bottomRightY: 20,
				chipX: 1,
				chipY: 1,
				coordX: 100,
				coordY: 200,
				mFOVno: 1,
				sFOVno: 1,
				defectNo: 1,
				area: 200,
				toolExecutionDate: 1668580100,
				resultExecutionDate: 1668590100,
				toolName: "tool-1",
				resultName: "result-1",
				className: "Class 1",
				recipeName: "Recipe 1",
				category: 1,
				predicted: 1,
				defectId: 0,
				src: "",
			},
		];

		useDatasetSpy.mockReturnValue({
			datasetName: "test-dataset",
			datasetType: "train",
			setDatasetName: vi.fn(),
			setDatasetType: vi.fn(),
		});

		getDatasetDefectSpy.mockResolvedValue({
			total: 1,
			results: mockDefects,
		});

		const { result } = renderHook(() => useDatasetDefect(), {
			wrapper: Provider,
		});

		await act(async () => {
			result.current.setDatasetDefect();
		});

		await waitFor(() => {
			expect(getDatasetDefectSpy).toHaveBeenCalledTimes(1);
		});

		// API が正しいパラメータで呼ばれたことを確認
		expect(getDatasetDefectSpy).toHaveBeenCalledWith(
			"train",
			"test-dataset",
			expect.objectContaining({
				start: 0,
				limit: 10000,
				sort: [{ field: "datasetId", direction: "asc" }],
			}),
			expect.any(AbortSignal),
		);

		// 結果が状態に反映されることを確認
		await waitFor(() => {
			expect(result.current.defectList).toStrictEqual(mockDefects);
			expect(result.current.total).toBe(1);
		});
	});

	test("setDatasetDefect: API エラー時にコンソールエラーが出力される", async () => {
		const consoleErrorSpy = vi
			.spyOn(console, "error")
			.mockImplementation(() => {});

		useDatasetSpy.mockReturnValue({
			datasetName: "test-dataset",
			datasetType: "train",
			setDatasetName: vi.fn(),
			setDatasetType: vi.fn(),
		});

		const testError = new Error("API Error");
		getDatasetDefectSpy.mockRejectedValue(testError);

		const { result } = renderHook(() => useDatasetDefect(), {
			wrapper: Provider,
		});

		await act(async () => {
			result.current.setDatasetDefect();
		});

		await waitFor(() => {
			expect(consoleErrorSpy).toHaveBeenCalledWith(
				"getDatasetDefect fetch fail.",
				testError,
			);
		});

		consoleErrorSpy.mockRestore();
	});

	test("setDatasetDefect: className フィールドが defectClass に変換されて送信される", async () => {
		useDatasetSpy.mockReturnValue({
			datasetName: "test-dataset",
			datasetType: "train",
			setDatasetName: vi.fn(),
			setDatasetType: vi.fn(),
		});

		getDatasetDefectSpy.mockResolvedValue({
			total: 0,
			results: [],
		});

		const { result } = renderHook(() => useDatasetDefect(), {
			wrapper: Provider,
		});

		// sort に defectClassName を設定
		act(() => {
			result.current.setSort([{ field: "defectClassName", direction: "desc" }]);
		});

		await act(async () => {
			result.current.setDatasetDefect();
		});

		await waitFor(() => {
			expect(getDatasetDefectSpy).toHaveBeenCalledWith(
				"train",
				"test-dataset",
				expect.objectContaining({
					sort: [{ field: "defectClass", direction: "desc" }],
				}),
				expect.any(AbortSignal),
			);
		});
	});
});

describe("convertSortField (内部ロジック検証)", () => {
	// 本来private関数なのでユニットテストの対象外だが
	// 処理内容を検証したいのでコピペして確認する
	const fieldConvertMap: Record<string, string> = {
		defectClassName: "defectClass",
	};
	const convertSortField = (sorts: Sort[]): Sort[] => {
		return sorts.map((sort) => ({
			...sort,
			field: fieldConvertMap[sort.field] || sort.field,
		}));
	};

	test("変換Mapに存在しない場合、field名を変換しないこと", () => {
		const inputSort: Sort[] = [{ field: "defectClass", direction: "asc" }];
		const expectSort: Sort[] = [{ field: "defectClass", direction: "asc" }];
		const outputSort = convertSortField(inputSort);
		expect(outputSort).toStrictEqual(expectSort);
	});

	test("変換Mapに存在する場合、field名を変換すること", () => {
		const inputSort: Sort[] = [{ field: "defectClassName", direction: "asc" }];
		const expectSort: Sort[] = [{ field: "defectClass", direction: "asc" }];
		const outputSort = convertSortField(inputSort);
		expect(outputSort).toStrictEqual(expectSort);
	});
});
