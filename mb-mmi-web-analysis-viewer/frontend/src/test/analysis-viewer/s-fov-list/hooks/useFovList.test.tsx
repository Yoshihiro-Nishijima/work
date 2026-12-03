import { act, cleanup, renderHook } from "@testing-library/react";
import { Provider, createStore } from "jotai";
import { Point } from "pixi.js";
import { afterEach, describe, expect, test, vi } from "vitest";

import {
	analysisFovListAtom,
	analysisSelectedFovAtom,
	useAnalysisDefaultSelectedSFov,
} from "~/features/analysis-viewer/s-fov-list/hooks/useFovList";
import type { Fov } from "~/features/s-fov-list/types";

const selectionMocks = vi.hoisted(() => ({
	setMfovnoForSEMImage: vi.fn(),
	setSfovnoForSEMImage: vi.fn(),
	setSelectedChipIndex: vi.fn(),
}));

vi.mock("~/features/analysis-viewer/map-data/hooks", () => ({
	useAnalysisMfovnoForSEMImage: () => ({
		setMfovnoForSEMImage: selectionMocks.setMfovnoForSEMImage,
	}),
	useAnalysisSfovnoForSEMImage: () => ({
		setSfovnoForSEMImage: selectionMocks.setSfovnoForSEMImage,
	}),
}));

vi.mock("~/features/analysis-viewer/core/hooks/useMapSelectionStatus", () => ({
	useAnalysisMapSelectionStatus: () => ({
		setSelectedChipIndex: selectionMocks.setSelectedChipIndex,
	}),
}));

const fov = (imageid: number, mfovno: number, sfovno: number): Fov => ({
	imageid,
	mfovno,
	sfovno,
	areano: 1,
	seqno: imageid,
	indexX: imageid + 2,
	indexY: imageid + 3,
	coordX: 10,
	coordY: 20,
	defectNum: 0,
});

describe("Analysis Viewer useAnalysisDefaultSelectedSFov", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("指定sFOVが一覧にあれば選択し、MapとSEMの状態を更新する", () => {
		const first = fov(1, 10, 20);
		const target = fov(2, 11, 21);
		const store = createStore();
		store.set(analysisFovListAtom, [first, target]);

		const { result } = renderHook(() => useAnalysisDefaultSelectedSFov(), {
			wrapper: ({ children }) => <Provider store={store}>{children}</Provider>,
		});

		act(() => result.current.initSelectedSFov(target));

		expect(store.get(analysisSelectedFovAtom)).toEqual(target);
		expect(selectionMocks.setMfovnoForSEMImage).toHaveBeenCalledWith(
			target.mfovno,
		);
		expect(selectionMocks.setSfovnoForSEMImage).toHaveBeenCalledWith(
			target.sfovno,
		);
		expect(selectionMocks.setSelectedChipIndex).toHaveBeenCalledWith(
			new Point(target.indexX, target.indexY),
		);
	});

	test("指定sFOVが一覧にない場合は先頭を選択し、既存選択は上書きしない", () => {
		const first = fov(1, 10, 20);
		const target = fov(2, 11, 21);
		const store = createStore();
		store.set(analysisFovListAtom, [first, target]);

		const { result, rerender } = renderHook(
			() => useAnalysisDefaultSelectedSFov(),
			{
				wrapper: ({ children }) => (
					<Provider store={store}>{children}</Provider>
				),
			},
		);

		act(() => result.current.initSelectedSFov(fov(3, 12, 22)));

		expect(store.get(analysisSelectedFovAtom)).toEqual(first);
		expect(selectionMocks.setMfovnoForSEMImage).toHaveBeenCalledWith(
			first.mfovno,
		);
		expect(selectionMocks.setSfovnoForSEMImage).toHaveBeenCalledWith(
			first.sfovno,
		);
		expect(selectionMocks.setSelectedChipIndex).toHaveBeenCalledWith(
			new Point(first.indexX, first.indexY),
		);

		vi.clearAllMocks();
		rerender();
		act(() => result.current.initSelectedSFov(target));

		expect(store.get(analysisSelectedFovAtom)).toEqual(first);
		expect(selectionMocks.setMfovnoForSEMImage).not.toHaveBeenCalled();
		expect(selectionMocks.setSfovnoForSEMImage).not.toHaveBeenCalled();
		expect(selectionMocks.setSelectedChipIndex).not.toHaveBeenCalled();
	});

	test("一覧が空の場合は選択せずMap・SEM状態も更新しない", () => {
		const store = createStore();
		store.set(analysisFovListAtom, []);

		const { result } = renderHook(() => useAnalysisDefaultSelectedSFov(), {
			wrapper: ({ children }) => <Provider store={store}>{children}</Provider>,
		});

		act(() => result.current.initSelectedSFov(undefined));

		expect(store.get(analysisSelectedFovAtom)).toBeUndefined();
		expect(selectionMocks.setMfovnoForSEMImage).not.toHaveBeenCalled();
		expect(selectionMocks.setSfovnoForSEMImage).not.toHaveBeenCalled();
		expect(selectionMocks.setSelectedChipIndex).not.toHaveBeenCalled();
	});
});
