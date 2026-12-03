import { act, cleanup, renderHook } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import type { DefectRecord } from "~/features/defect-list/types";
import {
	DEFECT_LIST_TABIDX,
	SFOV_LIST_TABIDX,
	useListSectionTabIdx,
} from "~/features/misc/hooks/useListSectionTabIdx";
import * as useSelectedDefect from "~/features/misc/hooks/useSelectedDefect";
import * as useFovList from "~/features/s-fov-list/hooks/useFovList";
import type { Fov } from "~/features/s-fov-list/types";

const dummyDefect = {
	topLeftX: 1,
	topLeftY: 1,
	bottomRightX: 1,
	bottomRightY: 1,
	defectId: 1,
	abnormality: 1,
	gray: 100,
	grayDiff: 1,
	width: 1,
	height: 1,
	layers: [1, 1],
	caughtBy: 1,
	mFOVno: 1,
	sFOVno: 1,
	src: "/api/capture-rate-calculator/clipping-defects-row/1.png",
	coordX: 254524,
	coordY: 3689585,
	chipX: 1,
	chipY: 1,
	defectNo: 1,
	defectClass: 0,
	area: 1,
} satisfies DefectRecord;

const dummyFOV = {
	imageid: 1,
	mfovno: 1,
	sfovno: 1,
	areano: 1,
	seqno: 1,
	indexX: 0,
	indexY: 0,
	coordX: 10000000,
	coordY: 10000000,
	defectNum: 10,
} satisfies Fov;

const useFovListSpy = vi.spyOn(useFovList, "useFovList");
const useFovListSpyDefault = {
	total: 0,
	fovList: [],
	pagination: { page: 1, pageSize: 10000 },
	selectedFov: dummyFOV,
	selectedFovListForTraining: [],
	getFovByFovNo: vi.fn(),
};

const useSelectedDefectSpy = vi.spyOn(useSelectedDefect, "useSelectedDefect");
const useSelectedDefectSpyDefault = {
	selectedDefect: dummyDefect,
	setSelectedDefect: vi.fn(),
};

describe("useListSectionIdx", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("useListSectionTabIdx プロパティの初期値確認", () => {
		const { result } = renderHook(() => useListSectionTabIdx(), {
			wrapper,
		});

		expect(result.current.listSectionTabIdx).toEqual(SFOV_LIST_TABIDX);
	});

	test("useListSectionTabIdx listSectionTabIdxにDEFECT_LIST_TABIDXをセットする", () => {
		const { result } = renderHook(() => useListSectionTabIdx(), {
			wrapper,
		});

		act(() => {
			result.current.setListSectionTabIdx(DEFECT_LIST_TABIDX);
		});

		expect(result.current.listSectionTabIdx).toEqual(DEFECT_LIST_TABIDX);
	});

	test("useListSectionTabIdx selectedFov、selectedDefectが共にnull以外の場合、listSectionTabIdxを更新しない", () => {
		useFovListSpy.mockReturnValue({
			...useFovListSpyDefault,
			selectedFov: undefined,
		});
		useSelectedDefectSpy.mockReturnValue({
			...useSelectedDefectSpyDefault,
			selectedDefect: undefined,
		});

		const { result } = renderHook(() => useListSectionTabIdx(), {
			wrapper,
		});

		expect(result.current.listSectionTabIdx).toEqual(SFOV_LIST_TABIDX);
	});

	test("useListSectionTabIdx selectedFovがnull、selectedDefectがnull以外の場合、listSectionTabIdxにDEFECT_LIST_TABIDXをセットする", () => {
		useFovListSpy.mockReturnValue({
			...useFovListSpyDefault,
			selectedFov: undefined,
		});
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectSpyDefault);

		const { result } = renderHook(() => useListSectionTabIdx(), {
			wrapper,
		});

		expect(result.current.listSectionTabIdx).toEqual(DEFECT_LIST_TABIDX);
	});

	test("useListSectionTabIdx selectedFovがnull以外、selectedDefectがnullの場合、listSectionTabIdxにSFOV_LIST_TABIDXをセットする", () => {
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useSelectedDefectSpy.mockReturnValue({
			...useSelectedDefectSpyDefault,
			selectedDefect: undefined,
		});

		const { result } = renderHook(() => useListSectionTabIdx(), {
			wrapper,
		});

		expect(result.current.listSectionTabIdx).toEqual(SFOV_LIST_TABIDX);
	});

	test("useListSectionTabIdx selectedFov、selectedDefectがともにnullの場合、listSectionTabIdxを更新しない", () => {
		useFovListSpy.mockReturnValue({
			...useFovListSpyDefault,
			selectedFov: undefined,
		});
		useSelectedDefectSpy.mockReturnValue({
			...useSelectedDefectSpyDefault,
			selectedDefect: undefined,
		});

		const { result } = renderHook(() => useListSectionTabIdx(), {
			wrapper,
		});

		expect(result.current.listSectionTabIdx).toEqual(SFOV_LIST_TABIDX);
	});
});
