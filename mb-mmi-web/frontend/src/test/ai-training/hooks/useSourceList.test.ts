import { act, renderHook } from "@testing-library/react";
import * as Jotai from "jotai";
import React from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import * as useCreateDatasetParam from "~/features/ai-training/hooks/useCreateDatasetParam";
import { useSourceList } from "~/features/ai-training/hooks/useSourceList";
import type {
	Dataset,
	DatasetSource,
	Result,
	Source,
} from "~/features/ai-training/types";

const useCreateDatasetParamSpy = vi.spyOn(
	useCreateDatasetParam,
	"useCreateDatasetParam",
);

// ---- Test Utilities ----
const wrapper: React.FC<React.PropsWithChildren> = ({ children }) =>
	React.createElement(Jotai.Provider, null, children);
const renderHookWithProvider = () =>
	renderHook(() => useSourceList(), { wrapper });

const makeDataset = (over: Partial<Dataset> = {}): Dataset => ({
	datasetType: over.datasetType ?? "ADC",
	datasetName: over.datasetName ?? "ds",
	createdDate: over.createdDate ?? Date.now(),
	lastModifiedDate: over.lastModifiedDate ?? Date.now(),
});
const makeResult = (over: Partial<Result> = {}): Result =>
	({
		name: over.name ?? "res",
		recipe: over.recipe ?? "rec",
		executionDate: over.executionDate ?? Date.now(),
		jobType: over.jobType ?? "D2D",
	}) as Result;

const baseUseCreateDatasetParamMock = () => {
	const mock = {
		datasetType: "ADC",
		setDatasetType: vi.fn(),
		resetDatasetType: vi.fn(),
		datasetName: "Dataset Name",
		setDatasetName: vi.fn(),
		resetDatasetName: vi.fn(),
		sourceList: [
			{
				id: 1,
				sourceType: "Dataset" as const,
				dataset: {
					datasetName: "A",
					createdDate: 1,
					lastModifiedDate: 1,
					datasetType: "ADC",
				},
			} as DatasetSource,
			{
				id: 2,
				sourceType: "Result" as const,
				result: {
					name: "B",
					toolData: "tool",
					status: 0,
					processTime: 1,
					executionDate: 1,
					reExecuted: 0,
					class: "cls",
					idw: "idw",
					idp: "idp",
					recipe: "B",
					port: "P1",
					slotNo: 1,
					lotID: "LOT",
					processID: "PROC",
					jobType: "D2D",
					operator: "op",
					comment: "",
					imageNum: 1,
					error: "",
				},
			} as Source,
			{
				id: 3,
				sourceType: "Dataset" as const,
				dataset: {
					datasetName: "C",
					createdDate: 1,
					lastModifiedDate: 1,
					datasetType: "ADC",
				},
			} as DatasetSource,
		] as Source[],
		setSourceList: undefined as unknown as ReturnType<typeof vi.fn>,
	};

	// setSourceList を実装: 渡された配列または updater 関数を受け取り、mock.sourceList に in-place で適用する
	mock.setSourceList = vi.fn(
		(arg: Source[] | ((prev: Source[]) => Source[] | undefined)) => {
			const prev = mock.sourceList ?? [];
			let next: Source[] | undefined;
			if (typeof arg === "function") {
				try {
					next = (arg as (p: Source[]) => Source[] | undefined)(prev || []);
				} catch {
					next = undefined;
				}
			} else {
				next = arg;
			}
			if (next && Array.isArray(next)) {
				mock.sourceList.splice(0, mock.sourceList.length, ...next);
			}
			return mock.sourceList;
		},
	);

	return mock;
};

describe("useSourceList", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	describe("addDatasetSource,addResultSource", () => {
		test("追加成功", () => {
			const mock = baseUseCreateDatasetParamMock();
			mock.sourceList = [];
			useCreateDatasetParamSpy.mockReturnValue(mock);

			const { result } = renderHookWithProvider();
			act(() => {
				const s1 = result.current.addDatasetSource(
					makeDataset({ datasetName: "d1" }),
				);
				const s2 = result.current.addResultSource(makeResult({ recipe: "r1" }));
				expect(s1).toBe("success");
				expect(s2).toBe("success");
			});

			expect(mock.setSourceList).toBeCalledTimes(2);
			expect(result.current.lastAddStatus).toBe("success");
			expect(result.current.message).toBe(
				"The source was added in the source list.",
			);
		});

		test("10件目の追加は成功", () => {
			const mock = baseUseCreateDatasetParamMock();
			mock.sourceList = Array.from({ length: 9 }, (_, i) => ({
				id: i + 1,
				sourceType: "Dataset" as const,
				dataset: makeDataset({ datasetName: `ds-${i + 1}` }),
			}));
			useCreateDatasetParamSpy.mockReturnValue(mock);

			const { result } = renderHookWithProvider();

			act(() => {
				const status = result.current.addDatasetSource(
					makeDataset({ datasetName: "ds-10" }),
				);
				expect(status).toBe("success");
			});

			expect(mock.setSourceList).toBeCalled();
			expect(result.current.lastAddStatus).toBe("success");
			expect(result.current.message).toBe(
				"The source was added in the source list.",
			);
		});

		test("11件目のDataset追加は失敗し、エラーメッセージを表示", () => {
			const mock = baseUseCreateDatasetParamMock();
			mock.sourceList = Array.from({ length: 10 }, (_, i) => ({
				id: i + 1,
				sourceType: "Dataset" as const,
				dataset: makeDataset({ datasetName: `ds-${i + 1}` }),
			}));
			useCreateDatasetParamSpy.mockReturnValue(mock);

			const { result } = renderHookWithProvider();

			act(() => {
				const status = result.current.addDatasetSource(
					makeDataset({ datasetName: "ds-11" }),
				);
				expect(status).toBe("error");
			});

			expect(mock.setSourceList).not.toBeCalled();
			expect(result.current.lastAddStatus).toBe("error");
			expect(result.current.message).toBe(
				"The source list is full. A maximum of 10 data can be added.",
			);
			expect(result.current.lastAddSeq).toBe(1);
		});

		test("11件目のResult追加は失敗し、エラーメッセージを表示", () => {
			const mock = baseUseCreateDatasetParamMock();
			mock.sourceList = Array.from({ length: 10 }, (_, i) => ({
				id: i + 1,
				sourceType: "Result" as const,
				result: makeResult({ recipe: `rec-${i + 1}` }),
			}));
			useCreateDatasetParamSpy.mockReturnValue(mock);

			const { result } = renderHookWithProvider();

			act(() => {
				const status = result.current.addResultSource(
					makeResult({ recipe: "rec-11" }),
				);
				expect(status).toBe("error");
			});

			expect(mock.setSourceList).not.toBeCalled();
			expect(result.current.lastAddStatus).toBe("error");
			expect(result.current.message).toContain(
				"The source list is full. A maximum of 10 data can be added.",
			);
		});

		test("Result 重複追加", () => {
			const mock = baseUseCreateDatasetParamMock();
			useCreateDatasetParamSpy.mockReturnValue(mock);

			const { result } = renderHookWithProvider();
			const res = makeResult({
				recipe: "B",
				executionDate: 1,
				jobType: "D2D",
			});
			act(() => {
				const first = result.current.addResultSource(res);
				expect(first).toBe("warning");
			});

			expect(mock.setSourceList).not.toBeCalled();
			expect(result.current.lastAddStatus).toBe("warning");
			expect(result.current.message).toBe(
				"The source is already added in the source list.",
			);
		});

		test("Dataset 重複追加", () => {
			const mock = baseUseCreateDatasetParamMock();
			useCreateDatasetParamSpy.mockReturnValue(mock);

			const { result } = renderHookWithProvider();
			const ds = makeDataset({
				datasetName: "A",
				createdDate: 1,
				datasetType: "ADC",
			});
			act(() => {
				const second = result.current.addDatasetSource(ds);
				expect(second).toBe("warning");
			});
			expect(mock.setSourceList).not.toBeCalled();
			expect(result.current.lastAddStatus).toBe("warning");
			expect(result.current.message).toBe(
				"The source is already added in the source list.",
			);
		});

		test("datasetType不適合", () => {
			const mock = baseUseCreateDatasetParamMock();
			useCreateDatasetParamSpy.mockReturnValue(mock);
			const { result } = renderHookWithProvider();
			// ADC で jobType OTHER を追加 (不正)
			act(() => {
				const status = result.current.addResultSource(
					makeResult({ jobType: "OTHER" as Result["jobType"] }),
				);
				expect(status).toBe("error");
			});
			expect(mock.setSourceList).not.toBeCalled();
			expect(result.current.lastAddStatus).toBe("error");
			expect(result.current.message).toContain("not compatible");
		});

		test("選択行直後に挿入", () => {
			const mock = baseUseCreateDatasetParamMock();
			useCreateDatasetParamSpy.mockReturnValue(mock);
			const { result } = renderHookWithProvider();
			// B を選択
			const b = mock.sourceList[1];
			act(() => {
				result.current.setSelectedSource(b);
			});
			// Result を追加
			act(() => {
				result.current.addResultSource(makeResult({ recipe: "R" }));
			});

			expect(mock.setSourceList).toBeCalled();
			const names = mock.sourceList.map((s) =>
				s.sourceType === "Dataset" ? s.dataset.datasetName : s.result.recipe,
			);
			expect(names).toEqual(["A", "B", "R", "C"]);
		});
	});

	test("moveUp 並び替え & 境界で不変", () => {
		const mock = baseUseCreateDatasetParamMock();
		useCreateDatasetParamSpy.mockReturnValue(mock);
		const { result } = renderHookWithProvider();

		// B を上へ
		act(() => {
			result.current.setSelectedSource(mock.sourceList[1]);
		});
		act(() => {
			result.current.moveUp();
		});

		expect(mock.setSourceList).toBeCalled();
		const names = mock.sourceList.map((s) =>
			s.sourceType === "Dataset" ? s.dataset.datasetName : s.result.recipe,
		);
		expect(names).toEqual(["B", "A", "C"]);
		mock.setSourceList.mockClear();
		// 先頭をさらに moveUp -> 追加の呼び出しが発生していないことを検証
		act(() => {
			result.current.moveUp();
		});
		expect(mock.setSourceList).not.toBeCalled();
	});

	test("moveDown 並び替え & 境界で不変", () => {
		const mock = baseUseCreateDatasetParamMock();
		useCreateDatasetParamSpy.mockReturnValue(mock);
		const { result } = renderHookWithProvider();

		// B を下へ
		act(() => {
			result.current.setSelectedSource(mock.sourceList[1]);
		});
		act(() => {
			result.current.moveDown();
		});
		expect(mock.setSourceList).toBeCalled();
		const names = mock.sourceList.map((s) =>
			s.sourceType === "Dataset" ? s.dataset.datasetName : s.result.recipe,
		);
		expect(names).toEqual(["A", "C", "B"]);
		mock.setSourceList.mockClear();
		// 末尾をさらに moveDown -> 追加の呼び出しが発生していないことを検証
		act(() => {
			result.current.moveDown();
		});
		expect(mock.setSourceList).not.toBeCalled();
	});

	test("removeSource で削除", () => {
		const mock = baseUseCreateDatasetParamMock();
		useCreateDatasetParamSpy.mockReturnValue(mock);
		const { result } = renderHookWithProvider();
		const first = mock.sourceList[0];
		const second = mock.sourceList[1];
		const third = mock.sourceList[2];
		// first を選択
		act(() => {
			result.current.setSelectedSource(first);
		});
		act(() => {
			result.current.removeSource();
		});
		expect(mock.sourceList).toEqual([second, third]);
		// 選択行もクリアされる
		expect(result.current.selectedSource).toBeUndefined();
	});

	test("removeAll で全削除", () => {
		const mock = baseUseCreateDatasetParamMock();
		useCreateDatasetParamSpy.mockReturnValue(mock);
		const { result } = renderHookWithProvider();

		const first = mock.sourceList[0];
		act(() => {
			result.current.setSelectedSource(first);
		});
		act(() => {
			result.current.removeAll();
		});
		expect(mock.sourceList).toEqual([]);
		// 選択行もクリアされる
		expect(result.current.selectedSource).toBeUndefined();
		// 再追加 -> id が 1 に戻る
		act(() => {
			result.current.addDatasetSource(makeDataset({ datasetName: "C" }));
		});
		expect(mock.sourceList.map((s) => s.id)).toEqual([1]);
		expect(result.current.lastAddSeq).toBe(1);
	});

	test("replaceSources でID再採番/状態リセット/選択解除", () => {
		const mock = baseUseCreateDatasetParamMock();
		useCreateDatasetParamSpy.mockReturnValue(mock);
		const { result } = renderHookWithProvider();
		// 事前にソース追加で lastAddSeq を進める & 選択
		act(() => {
			result.current.addDatasetSource(makeDataset({ datasetName: "X" })); // id1
			result.current.addDatasetSource(makeDataset({ datasetName: "Y" })); // id2
		});
		act(() => {
			result.current.setSelectedSource(mock.sourceList[1]); // select B
		});
		const preLastAddSeq = result.current.lastAddSeq;
		expect(preLastAddSeq).toBe(2);

		// 置き換え用ソース
		const newSources: Source[] = [
			{
				id: 99,
				sourceType: "Dataset" as const,
				dataset: makeDataset({ datasetName: "dataset1" }),
			},
			{
				id: 123,
				sourceType: "Dataset" as const,
				dataset: makeDataset({ datasetName: "dataset2" }),
			},
		];

		act(() => {
			result.current.replaceSources(newSources);
		});

		// 選択解除される
		expect(result.current.selectedSource).toBeUndefined();
		// メッセージ & ステータス & lastAddSeq リセット
		expect(result.current.message).toBeUndefined();
		expect(result.current.lastAddStatus).toBeUndefined();
		expect(result.current.lastAddSeq).toBe(0);
		// 長さは新配列の長さ
		expect(mock.setSourceList).toBeCalled();
		expect(mock.sourceList).toHaveLength(2);
		// ID 再採番 (1,2 になる)
		const ids = mock.sourceList.map((s) => s.id);
		expect(ids).toEqual([1, 2]);
		const names = mock.sourceList.map((s) =>
			s.sourceType === "Dataset" ? s.dataset.datasetName : s.result.name,
		);
		expect(names).toEqual(["dataset1", "dataset2"]);
	});

	test("replaceSources 後に追加するとIDは続きから採番される", () => {
		const mock = baseUseCreateDatasetParamMock();
		useCreateDatasetParamSpy.mockReturnValue(mock);
		const { result } = renderHookWithProvider();
		const newSources: Source[] = [
			{
				id: 10,
				sourceType: "Dataset" as const,
				dataset: makeDataset({ datasetName: "A1" }),
			},
		];
		// ID 1
		act(() => {
			result.current.replaceSources(newSources);
		});
		expect(mock.setSourceList).toBeCalled();
		const replaced = mock.sourceList as Source[] | undefined;
		expect(replaced).toBeDefined();
		// 追加 -> 次は 2
		act(() => {
			result.current.addDatasetSource(makeDataset({ datasetName: "A2" }));
		});
		expect(mock.setSourceList).toBeCalled();
		expect(mock.sourceList).toHaveLength(2);
		// ID 再採番 (1,2 になる)
		const ids = mock.sourceList.map((s) => s.id);
		expect(ids).toEqual([1, 2]);
	});

	describe("addable フラグ", () => {
		test("ソースリストが空の場合、addable は true", () => {
			const mock = baseUseCreateDatasetParamMock();
			mock.sourceList = [];
			useCreateDatasetParamSpy.mockReturnValue(mock);

			const { result } = renderHookWithProvider();
			expect(result.current.addable).toBe(true);
		});

		test("ソースリストが9件の場合、addable は true", () => {
			const mock = baseUseCreateDatasetParamMock();
			mock.sourceList = Array.from({ length: 9 }, (_, i) => ({
				id: i + 1,
				sourceType: "Dataset" as const,
				dataset: makeDataset({ datasetName: `ds-${i + 1}` }),
			}));
			useCreateDatasetParamSpy.mockReturnValue(mock);

			const { result } = renderHookWithProvider();
			expect(result.current.addable).toBe(true);
		});

		test("ソースリストが10件の場合、addable は false", () => {
			const mock = baseUseCreateDatasetParamMock();
			mock.sourceList = Array.from({ length: 10 }, (_, i) => ({
				id: i + 1,
				sourceType: "Dataset" as const,
				dataset: makeDataset({ datasetName: `ds-${i + 1}` }),
			}));
			useCreateDatasetParamSpy.mockReturnValue(mock);

			const { result } = renderHookWithProvider();
			expect(result.current.addable).toBe(false);
		});

		test("ソースリストが11件の場合、addable は false", () => {
			const mock = baseUseCreateDatasetParamMock();
			mock.sourceList = Array.from({ length: 11 }, (_, i) => ({
				id: i + 1,
				sourceType: "Dataset" as const,
				dataset: makeDataset({ datasetName: `ds-${i + 1}` }),
			}));
			useCreateDatasetParamSpy.mockReturnValue(mock);

			const { result } = renderHookWithProvider();
			expect(result.current.addable).toBe(false);
		});
	});
});
