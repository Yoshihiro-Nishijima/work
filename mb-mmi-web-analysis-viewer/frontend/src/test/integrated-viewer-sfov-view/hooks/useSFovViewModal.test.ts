import { act, cleanup, renderHook } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import { useSFovViewModal } from "~/features/integrated-viewer-sfov-view/hooks/useSFovViewModal";
import * as useSfovnoForSEMImage from "~/features/map/hooks/useSfovnoForSEMImage";

import type { DefectRecord } from "~/features/defect-list/types";
import * as useSFov from "~/features/integrated-viewer-map/hooks/useSFov";
import * as useSelectedDefect from "~/features/misc/hooks/useSelectedDefect";
import { existsCoordAtom } from "~/features/s-fov-image/hooks/useSEMImage";
import * as useFovList from "~/features/s-fov-list/hooks/useFovList";
import { selectedFovAtom } from "~/features/s-fov-list/hooks/useFovList";
import type { Fov } from "~/features/s-fov-list/types";

const initSFovViewSEMImageInfo = vi.fn();
const useSfovnoForSEMImageSpy = vi.spyOn(
	useSfovnoForSEMImage,
	"useSfovnoForSEMImage",
);
useSfovnoForSEMImageSpy.mockReturnValue({
	sfovnoForSEMImage: undefined,
	setSfovnoForSEMImage: vi.fn(),
	initSFovViewSEMImageInfo,
});

const useFovListSpy = vi.spyOn(useFovList, "useFovList");
const useFovListSpyDefault = {
	total: 0,
	fovList: [],
	pagination: { page: 1, pageSize: 10000 },
	selectedFov: undefined,
	selectedFovListForTraining: [],
	getFovByFovNo: vi.fn(),
};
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

const selectedDefectAtomSpy = vi.spyOn(
	useSelectedDefect.selectedDefectAtom,
	"read",
);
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

const existsCoordAtomSpy = vi.spyOn(existsCoordAtom, "read");

const useSFovSpy = vi.spyOn(useSFov, "useSFov");
const setIsSpecifiedCoordInSelectedSFov = vi.fn();
useSFovSpy.mockReturnValue({
	chipX: 0,
	chipY: 0,
	sFovX: 0,
	sFovY: 0,
	setChipX: vi.fn(),
	setChipY: vi.fn(),
	setSFovX: vi.fn(),
	setSFovY: vi.fn(),
	setMfovnoAndSfovno: vi.fn(),
	notFoundSFov: false,
	setIsSpecifiedCoordInSelectedSFov,
	isSpecifiedCoordInSFov: false,
	getSpecifiedCoordForCanvas: vi.fn(),
});

describe("useSfovViewModal", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		useFovListSpy.mockReset();
		existsCoordAtomSpy.mockReset();
		selectedFovAtomSpy.mockReset();
		selectedDefectAtomSpy.mockReset();
	});

	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("useSfovViewModalの初期値確認 ", () => {
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		existsCoordAtomSpy.mockReturnValue(true);
		selectedFovAtomSpy.mockReturnValue(undefined);
		selectedDefectAtomSpy.mockReturnValue(undefined);

		const { result } = renderHook(() => useSFovViewModal(), { wrapper });
		expect(result.current.isSFovViewModalOpen).toBe(false);
	});

	test("updateSFovViewModalOpen(OPEN) sFov座標設定済み", () => {
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		existsCoordAtomSpy.mockReturnValue(true);
		selectedFovAtomSpy.mockReturnValue(undefined);
		selectedDefectAtomSpy.mockReturnValue(undefined);

		const setValue = true;
		const { result } = renderHook(() => useSFovViewModal(), { wrapper });
		act(() => {
			result.current.updateSFovViewModalOpen(true);
		});
		expect(result.current.isSFovViewModalOpen).toBe(setValue);
		expect(initSFovViewSEMImageInfo).toBeCalled();
		expect(setIsSpecifiedCoordInSelectedSFov).not.toBeCalled();
	});

	test("updateSFovViewModalOpen(OPEN) sFov座標未設定 sFov選択中", () => {
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		existsCoordAtomSpy.mockReturnValue(false);
		selectedFovAtomSpy.mockReturnValue(selectedFov);
		selectedDefectAtomSpy.mockReturnValue(undefined);

		const setValue = true;
		const { result } = renderHook(() => useSFovViewModal(), { wrapper });
		act(() => {
			result.current.updateSFovViewModalOpen(true);
		});
		expect(result.current.isSFovViewModalOpen).toBe(setValue);
		expect(initSFovViewSEMImageInfo).toBeCalled();
		expect(setIsSpecifiedCoordInSelectedSFov).toBeCalledWith(
			selectedFov.indexX,
			selectedFov.indexY,
			selectedFov.coordX,
			selectedFov.coordY,
		);
	});

	test("updateSFovViewModalOpen(OPEN) sFov座標未設定 defect選択中", () => {
		const getFovByFovNo = vi.fn().mockReturnValue(selectedFov);
		useFovListSpy.mockReturnValue({ ...useFovListSpyDefault, getFovByFovNo });
		existsCoordAtomSpy.mockReturnValue(false);
		selectedFovAtomSpy.mockReturnValue(undefined);
		selectedDefectAtomSpy.mockReturnValue(selectedDefect);

		const setValue = true;
		const { result } = renderHook(() => useSFovViewModal(), { wrapper });
		act(() => {
			result.current.updateSFovViewModalOpen(true);
		});
		expect(result.current.isSFovViewModalOpen).toBe(setValue);
		expect(initSFovViewSEMImageInfo).toBeCalled();
		expect(getFovByFovNo).toBeCalledWith(
			selectedDefect.mFOVno,
			selectedDefect.sFOVno,
		);
		expect(setIsSpecifiedCoordInSelectedSFov).toBeCalledWith(
			selectedFov.indexX,
			selectedFov.indexY,
			selectedFov.coordX,
			selectedFov.coordY,
		);
	});

	test("updateSFovViewModalOpen(OPEN) sFov座標未設定 sFov,defect未選択", () => {
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		existsCoordAtomSpy.mockReturnValue(false);
		selectedFovAtomSpy.mockReturnValue(undefined);
		selectedDefectAtomSpy.mockReturnValue(undefined);

		const setValue = true;
		const { result } = renderHook(() => useSFovViewModal(), { wrapper });
		act(() => {
			result.current.updateSFovViewModalOpen(true);
		});
		expect(result.current.isSFovViewModalOpen).toBe(setValue);
		expect(initSFovViewSEMImageInfo).toBeCalled();
		expect(setIsSpecifiedCoordInSelectedSFov).not.toBeCalled();
	});

	test("updateSFovViewModalOpen(CLOSE)", () => {
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		existsCoordAtomSpy.mockReturnValue(true);

		const setValue = false;
		const { result } = renderHook(() => useSFovViewModal(), { wrapper });
		act(() => {
			result.current.updateSFovViewModalOpen(false);
		});
		expect(result.current.isSFovViewModalOpen).toBe(setValue);
		expect(initSFovViewSEMImageInfo).not.toBeCalled();
	});
});
