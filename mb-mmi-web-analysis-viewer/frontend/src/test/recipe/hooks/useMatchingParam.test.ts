import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { useAtom, useAtomValue } from "jotai";
import { useSetAtom } from "jotai/react";
import { afterAll, describe, expect, test, vi } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import {
	areaNosAtom,
	editAreaNosAtom,
	matchingSelector,
	selectedAreaNoAtom,
	updateAllMatching,
	useMatchingParam,
	useSetMatchingParam,
} from "~/features/recipe/hooks";
import type {
	AlignmentMode,
	ErosionMitigation,
	MatchingArea,
	MatchingLayerType,
	MatchingMethod,
	MatchingParam,
	ReductionRatio,
} from "~/features/recipe/types";

const renderDisplay = () =>
	renderHook(
		() => {
			const {
				layerType,
				searchArea,
				matchingArea,
				matchingMethod,
				erosionMitigation,
				alignmentMode,
				reductionRatio,
				disabledImitation,
				searchAreaRange,
			} = useMatchingParam();
			const selectorMap = useAtomValue(matchingSelector);
			const matchingParam = selectorMap.get(0);
			const {
				setMatchingParam,
				setLayerType,
				setSearchArea,
				setMatchingArea,
				setMatchingMethod,
				setErosionMitigation,
				setAlignmentMode,
				setReductionRatio,
			} = useSetMatchingParam();
			const [selectedAreaNo, setSelectedAreaNo] = useAtom(selectedAreaNoAtom);
			const setEditAreaNos = useSetAtom(editAreaNosAtom);
			const setUpdateAllMatching = useSetAtom(updateAllMatching);
			return {
				layerType,
				searchArea,
				matchingArea,
				matchingMethod,
				erosionMitigation,
				alignmentMode,
				reductionRatio,
				disabledImitation,
				searchAreaRange,
				matchingParam,
				selectorMap,
				setMatchingParam,
				setLayerType,
				setSearchArea,
				setMatchingArea,
				setMatchingMethod,
				setErosionMitigation,
				setAlignmentMode,
				setReductionRatio,
				selectedAreaNo,
				setSelectedAreaNo,
				setEditAreaNos,
				setUpdateAllMatching,
			};
		},
		{ wrapper },
	);
interface InitMatchinfParam {
	layerType: MatchingLayerType;
	searchArea: number;
	matchingArea: MatchingArea;
	matchingMethod: MatchingMethod;
	erosionMitigation: ErosionMitigation | undefined;
	alignmentMode: AlignmentMode | undefined;
	reductionRatio: ReductionRatio | undefined;
}

const initMatchingParam: InitMatchinfParam = {
	layerType: "All",
	searchArea: 0,
	matchingArea: "Original",
	matchingMethod: "Unique Plane",
	erosionMitigation: undefined,
	alignmentMode: undefined,
	reductionRatio: undefined,
};

describe("MatchingParamカスタムフック 確認", () => {
	afterAll(() => {
		cleanup();
	});
	test("updateAllMatchingの動作", async () => {
		// areaNosAtomをモック
		const areaNosAtomReadSpy = vi.spyOn(areaNosAtom, "read");
		areaNosAtomReadSpy.mockResolvedValue([0, 1]);

		const { result } = renderDisplay();
		act(() => {
			// 初期化処理
			result.current.setEditAreaNos((prev) => [...prev, 0]);
			result.current.setMatchingParam(initMatchingParam);
		});

		const newParam: MatchingParam = {
			layerType: "All",
			searchArea: 99,
			matchingArea: "Original",
			matchingMethod: "Unique Plane",
			erosionMitigation: "Off",
			alignmentMode: "Auto",
			reductionRatio: "1/1",
		};
		await act(async () => {
			result.current.setEditAreaNos([0, 1]);
			result.current.setMatchingParam(newParam);
			await result.current.setUpdateAllMatching();
		});
		await waitFor(() => {
			expect(result.current.selectorMap.get(0)?.searchArea).toBe(99);
			expect(result.current.selectorMap.get(1)?.searchArea).toBe(99);
		});
	});
	describe("layerTypeの 確認", () => {
		test("setの確認", async () => {
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setMatchingParam(initMatchingParam);
			});

			// 初期値
			expect(result.current.layerType).toBe("All");
			const expectLayterType = "All";
			// set
			result.current.setLayerType(expectLayterType);
			await waitFor(() => {
				expect(result.current.layerType).toBe(expectLayterType);
			});
		});
	});
	describe("searchAreaの 確認", () => {
		test("setの確認", async () => {
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setMatchingParam(initMatchingParam);
			});

			// 初期値
			expect(result.current.searchArea).toBe(0);
			const expectSearchArea = 1;
			// set
			result.current.setSearchArea(expectSearchArea);
			await waitFor(() => {
				expect(result.current.searchArea).toBe(expectSearchArea);
			});
		});
	});
	describe("matchingAreaの 確認", () => {
		test("setの確認", async () => {
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setMatchingParam(initMatchingParam);
			});

			// 初期値
			expect(result.current.matchingArea).toBe("Original");
			const expectMatchingArea = "Original";
			// set
			result.current.setMatchingArea(expectMatchingArea);
			await waitFor(() => {
				expect(result.current.matchingArea).toEqual(expectMatchingArea);
			});
		});
	});
	describe("matchingMethodの 確認", () => {
		test("setの確認", async () => {
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setMatchingParam(initMatchingParam);
			});

			// 初期値
			expect(result.current.matchingMethod).toBe("Unique Plane");
			const expectMatchingMethod = "Unique Plane";
			// set
			result.current.setMatchingMethod(expectMatchingMethod);
			await waitFor(() => {
				expect(result.current.matchingMethod).toEqual(expectMatchingMethod);
			});
		});
	});
	describe("erosionMitigationの 確認", () => {
		test("setの確認", async () => {
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setMatchingParam(initMatchingParam);
			});

			// 初期値
			expect(result.current.erosionMitigation).toBe(undefined);
			const expectErosionMitigation = "Off";
			// set
			result.current.setErosionMitigation(expectErosionMitigation);
			await waitFor(() => {
				expect(result.current.erosionMitigation).toEqual(
					expectErosionMitigation,
				);
			});
		});
	});
	describe("alignmentModeの 確認", () => {
		test("setの確認", async () => {
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setMatchingParam(initMatchingParam);
			});

			// 初期値
			expect(result.current.alignmentMode).toBe(undefined);
			const expectAlignmentMode = "Auto";
			// set
			result.current.setAlignmentMode(expectAlignmentMode);
			await waitFor(() => {
				expect(result.current.alignmentMode).toEqual(expectAlignmentMode);
			});
		});
	});
	describe("reductionRatioの 確認", () => {
		test("setの確認", async () => {
			const { result } = renderDisplay();
			act(() => {
				// 初期化処理
				result.current.setEditAreaNos((prev) => [...prev, 0]);
				result.current.setMatchingParam(initMatchingParam);
			});

			// 初期値
			expect(result.current.reductionRatio).toBe(undefined);
			const expectReductionRatio = "1/1";
			// set
			result.current.setReductionRatio(expectReductionRatio);
			await waitFor(() => {
				expect(result.current.reductionRatio).toEqual(expectReductionRatio);
			});
		});
	});

	test("disabledImitationの 確認", () => {
		const { result } = renderDisplay();
		act(() => {
			// 初期化処理
			result.current.setEditAreaNos((prev) => [...prev, 0]);
			result.current.setMatchingParam(initMatchingParam);
		});

		const expectDisabledImitation = true;
		expect(result.current.disabledImitation()).toBe(expectDisabledImitation);
	});

	test("searchAreaRangeの 確認", () => {
		const { result } = renderDisplay();
		act(() => {
			// 初期化処理
			result.current.setEditAreaNos((prev) => [...prev, 0]);
			result.current.setMatchingParam(initMatchingParam);
		});

		const expectSearchAreaRange = [2, 96];
		expect(result.current.searchAreaRange).toEqual(expectSearchAreaRange);
	});
});
