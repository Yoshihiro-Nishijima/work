import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { Point } from "pixi.js";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import type { DefectRecord } from "~/features/defect-list/types";
import * as useMfovnoForSEMImage from "~/features/map/hooks/useMfovnoForSEMImage";
import { useSfovnoForSEMImage } from "~/features/map/hooks/useSfovnoForSEMImage";
import * as useMapSelectionStatus from "~/features/misc/hooks/useMapSelectionStatus";
import { selectedDefectAtom } from "~/features/misc/hooks/useSelectedDefect";
import { selectedFovAtom } from "~/features/s-fov-list/hooks/useFovList";
import type { Fov } from "~/features/s-fov-list/types";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

const selectedFovAtomSpy = vi.spyOn(selectedFovAtom, "read");
const selectedFov: Fov = {
	imageid: 1,
	mfovno: 1,
	sfovno: 2,
	areano: 1,
	seqno: 1,
	indexX: 4,
	indexY: 0,
	coordX: 3140214,
	coordY: 7698036,
	defectNum: 5,
};

const selectedDefectAtomSpy = vi.spyOn(selectedDefectAtom, "read");
const selectedDefect: DefectRecord = {
	defectId: 1,
	topLeftX: 2470,
	topLeftY: 4156,
	bottomRightX: 2490,
	bottomRightY: 4239,
	abnormality: 8.482,
	defectClass: 0,
	gray: 211,
	grayDiff: 67,
	width: 42,
	height: 168,
	layers: [1, 2, 3],
	caughtBy: 1,
	src: "/api/capture-rate-calculator/clipping-defects-row/0.png",
	coordX: 3224245.68,
	coordY: 7635724.1,
	chipX: 10,
	chipY: 11,
	mFOVno: 3,
	sFOVno: 4,
	defectNo: 1,
	area: 1,
};

const useMfovnoForSEMImageSpy = vi.spyOn(
	useMfovnoForSEMImage,
	"useMfovnoForSEMImage",
);
const setMfovnoForSEMImageFn = vi.fn();
const useMfovnoForSEMImageSpyDefault = {
	mfovnoForSEMImage: undefined,
	setMfovnoForSEMImage: setMfovnoForSEMImageFn,
};
useMfovnoForSEMImageSpy.mockReturnValue(useMfovnoForSEMImageSpyDefault);

const useMapSelectionStatusSpy = vi.spyOn(
	useMapSelectionStatus,
	"useMapSelectionStatus",
);
const setSelectedChipIndexFn = vi.fn();
const useMapSelectionStatusSpyDefault = {
	selectedChipIndex: new Point(0, 0),
	setSelectedChipIndex: setSelectedChipIndexFn,
	selectedSfovPixelPoint: undefined,
	selectedDefectPixelPoint: undefined,
	isFirstSelect: false,
	setIsFirstSelect: vi.fn(),
};
useMapSelectionStatusSpy.mockReturnValue(useMapSelectionStatusSpyDefault);

const expectSfovno = 808;

describe("useSfovnoForSEMImage", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		selectedFovAtomSpy.mockReset();
		selectedDefectAtomSpy.mockReset();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("useSfovnoForSEMImage sfovnoForSEMImage初期値確認", () => {
		const { result } = renderHook(() => useSfovnoForSEMImage(), { wrapper });

		expect(result.current.sfovnoForSEMImage).toBeUndefined();
	});

	test("setSfovnoForSEMImage sfovnoForSEMImageに値をセットする", async () => {
		const { result } = renderHook(() => useSfovnoForSEMImage(), { wrapper });

		act(() => {
			result.current.setSfovnoForSEMImage(expectSfovno);
		});

		await waitFor(() => {
			expect(result.current.sfovnoForSEMImage).toEqual(expectSfovno);
		});
	});

	test("initSFovViewSEMImageInfo sfovnoForSEMImageがnull以外の場合", async () => {
		const { result } = renderHook(() => useSfovnoForSEMImage(), { wrapper });

		act(() => {
			result.current.setSfovnoForSEMImage(expectSfovno);
		});

		act(() => {
			result.current.initSFovViewSEMImageInfo();
		});

		await waitFor(() => {
			expect(result.current.sfovnoForSEMImage).toEqual(expectSfovno);
			expect(setMfovnoForSEMImageFn).not.toBeCalled();
			expect(setSelectedChipIndexFn).not.toBeCalled();
		});
	});

	test("initSFovViewSEMImageInfo selectedFovが存在する場合", async () => {
		selectedFovAtomSpy.mockReturnValue(selectedFov);
		selectedDefectAtomSpy.mockReturnValue(undefined);

		const { result } = renderHook(() => useSfovnoForSEMImage(), { wrapper });

		act(() => {
			result.current.initSFovViewSEMImageInfo();
		});

		await waitFor(() => {
			expect(result.current.sfovnoForSEMImage).toEqual(selectedFov.sfovno);
			expect(setMfovnoForSEMImageFn).not.toBeCalled();
			expect(setSelectedChipIndexFn).not.toBeCalled();
		});
	});

	test("initSFovViewSEMImageInfo selectedDefectが存在する場合", async () => {
		selectedFovAtomSpy.mockReturnValue(undefined);
		selectedDefectAtomSpy.mockReturnValue(selectedDefect);

		const { result } = renderHook(() => useSfovnoForSEMImage(), { wrapper });

		act(() => {
			result.current.initSFovViewSEMImageInfo();
		});

		await waitFor(() => {
			expect(result.current.sfovnoForSEMImage).toEqual(selectedDefect.sFOVno);
			expect(setMfovnoForSEMImageFn).toBeCalledWith(selectedDefect.mFOVno);
			expect(setSelectedChipIndexFn).toBeCalledWith(
				new Point(selectedDefect.chipX, selectedDefect.chipY),
			);
		});
	});

	test("initSFovViewSEMImageInfo selectedFov、selectedDefectともに存在しない場合", async () => {
		selectedFovAtomSpy.mockReturnValue(undefined);
		selectedDefectAtomSpy.mockReturnValue(undefined);

		const { result } = renderHook(() => useSfovnoForSEMImage(), { wrapper });

		act(() => {
			result.current.initSFovViewSEMImageInfo();
		});

		await waitFor(() => {
			expect(result.current.sfovnoForSEMImage).toBeUndefined();
			expect(setMfovnoForSEMImageFn).not.toBeCalled();
			expect(setSelectedChipIndexFn).not.toBeCalled();
		});
	});
});
