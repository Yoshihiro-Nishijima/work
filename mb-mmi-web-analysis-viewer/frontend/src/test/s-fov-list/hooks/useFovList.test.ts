import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { Point } from "pixi.js";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import * as useSFovListOfDisplayedMFovAtAllTime from "~/features/integrated-viewer-map/hooks/useMapSFovs";

import {
	type GridColDef,
	type GridFilterModel,
	GridLogicOperator,
} from "@mui/x-data-grid-pro";
import { Provider as wrapper } from "jotai";
import { act } from "react";
import type { DefectRecord } from "~/features/defect-list/types";
import * as useMfovnoForSEMImage from "~/features/map/hooks/useMfovnoForSEMImage";
import * as useSfovnoForSEMImage from "~/features/map/hooks/useSfovnoForSEMImage";
import * as useMapClickedStatus from "~/features/misc/hooks/useMapClickedStatus";
import * as useMapSelectionStatus from "~/features/misc/hooks/useMapSelectionStatus";
import * as useResultName from "~/features/misc/hooks/useResultName";
import * as useSelectedDefect from "~/features/misc/hooks/useSelectedDefect";
import { selectedSFovImageIdSetReadAtom } from "~/features/misc/hooks/useSelectedSFovImageIdList";
import {
	toPagingQueryParam,
	toSQLFilter,
} from "~/features/misc/types/pagingQueryParam";
import * as getFov from "~/features/s-fov-list/api/getFov";
import * as useFovFilter from "~/features/s-fov-list/hooks/useFovFilter";
import {
	fovListAtom,
	selectedFovAtom,
	useDefaultSelectedSFov,
	useFovList,
	useSetSFovList,
} from "~/features/s-fov-list/hooks/useFovList";
import type { Fov } from "~/features/s-fov-list/types";

const defectRecord: DefectRecord = {
	defectId: 1,
	topLeftX: 0,
	topLeftY: 0,
	bottomRightX: 1,
	bottomRightY: 1,
	abnormality: 1,
	defectClass: 1,
	gray: 100,
	grayDiff: 0,
	width: 1,
	height: 2,
	layers: [0, 0 + 1],
	caughtBy: 1,
	src: "",
	coordX: 254524,
	coordY: 3689585,
	chipX: 1,
	chipY: 0,
	mFOVno: 1,
	sFOVno: 1,
	defectNo: 1,
	area: 1,
};
const fetchedFovList: Fov[] = [
	{
		imageid: 5,
		defectNum: 5,
		seqno: 1,
		areano: 1,
		mfovno: 1,
		sfovno: 5,
		indexX: 4,
		indexY: 0,
		coordX: 3140216,
		coordY: 7698038,
	},
];
const defaultFovList = { total: 0, fovs: [] };
const pagination = { pageSize: 10000, page: 0 };
const testSelectedFov = {
	imageid: 1,
	mfovno: 1,
	sfovno: 1,
	areano: 1,
	seqno: 1,
	indexX: 4,
	indexY: 0,
	coordX: 3140214,
	coordY: 7698036,
	defectNum: 5,
};
const testFovList = {
	total: 3,
	fovs: [
		{
			imageid: 1,
			defectNum: 5,
			seqno: 1,
			areano: 1,
			mfovno: 1,
			sfovno: 1,
			indexX: 4,
			indexY: 0,
			coordX: 3140214,
			coordY: 7698036,
			sfovX: 12.4,
			sfovY: 10.5,
			nmpix: 2,
			frame: "TVx16",
			offsetX: 100,
			offsetY: 100,
		},
		{
			imageid: 2,
			defectNum: 2,
			seqno: 1,
			areano: 1,
			mfovno: 1,
			sfovno: 2,
			indexX: 2,
			indexY: 0,
			coordX: 3140215,
			coordY: 7698037,
			sfovX: 12.4,
			sfovY: 10.5,
			nmpix: 2,
			frame: "TVx16",
			offsetX: 100,
			offsetY: 100,
		},
		{
			imageid: 3,
			defectNum: 4,
			seqno: 1,
			areano: 1,
			mfovno: 1,
			sfovno: 3,
			indexX: 4,
			indexY: 0,
			coordX: 3140216,
			coordY: 7698038,
			sfovX: 12.4,
			sfovY: 10.5,
			nmpix: 2,
			frame: "TVx16",
			offsetX: 100,
			offsetY: 100,
		},
	],
};

const testDataFovs: Fov[] = [
	{
		imageid: 1,
		mfovno: 1,
		sfovno: 1,
		areano: 1,
		seqno: 1,
		indexX: 1,
		indexY: 1,
		coordX: 1,
		coordY: 1,
		defectNum: 1,
	},
	{
		imageid: 2,
		mfovno: 1,
		sfovno: 2,
		areano: 1,
		seqno: 1,
		indexX: 1,
		indexY: 1,
		coordX: 1,
		coordY: 1,
		defectNum: 1,
	},
];

// AtomSpy
const selectedSFovImageIdSetReadAtomSpy = vi.spyOn(
	selectedSFovImageIdSetReadAtom,
	"read",
);
selectedSFovImageIdSetReadAtomSpy.mockReturnValue(new Set([1]));
const selectedFovAtomSpy = vi.spyOn(selectedFovAtom, "read");
const selectedFovAtomSetSpy = vi.spyOn(selectedFovAtom, "write");
selectedFovAtomSpy.mockReturnValue(testSelectedFov);
const fovListAtomSpy = vi.spyOn(fovListAtom, "read");

// useMfovnoForSEMImageSpy
const useMfovnoForSEMImageSpy = vi.spyOn(
	useMfovnoForSEMImage,
	"useMfovnoForSEMImage",
);
const mfovnoForSEMImage: number | undefined = undefined;
const setMfovnoForSEMImage = vi.fn();
const useMfovnoForSEMImageSpyParam = {
	mfovnoForSEMImage,
	setMfovnoForSEMImage,
};
useMfovnoForSEMImageSpy.mockReturnValue(useMfovnoForSEMImageSpyParam);

// useSfovnoForSEMImageSpy
const useSfovnoForSEMImageSpy = vi.spyOn(
	useSfovnoForSEMImage,
	"useSfovnoForSEMImage",
);
const sfovnoForSEMImage: number | undefined = undefined;
const setSfovnoForSEMImage = vi.fn();
const initSFovViewSEMImageInfo = vi.fn();
const useSfovnoForSEMImageSpyParam = {
	sfovnoForSEMImage,
	setSfovnoForSEMImage,
	initSFovViewSEMImageInfo,
};
useSfovnoForSEMImageSpy.mockReturnValue(useSfovnoForSEMImageSpyParam);

// useMapClickedStatusSpy
const clickedPoint: Point | undefined = undefined;
const setClickedPoint = vi.fn();
const useMapClickedStatusSpy = vi.spyOn(
	useMapClickedStatus,
	"useMapClickedStatus",
);
const useMapClickedStatusSpyParam = {
	clickedPoint,
	clickedButton: undefined,
	clickedTargetName: undefined,
	clientPosition: undefined,
	clickEvent: undefined,
	setClickedPoint,
};
useMapClickedStatusSpy.mockReturnValue(useMapClickedStatusSpyParam);

// useMapSelectionStatusSpy
const useMapSelectionStatusSpy = vi.spyOn(
	useMapSelectionStatus,
	"useMapSelectionStatus",
);
const selectedChipIndex = new Point();
const setSelectedChipIndex = vi.fn();
const selectedSfovPixelPoint = new Point();
const selectedDefectPixelPoint = new Point();
const isFirstSelect = false;
const setIsFirstSelect = vi.fn();
const useMapSelectionStatusSpyDefaultParam = {
	selectedChipIndex,
	setSelectedChipIndex,
	selectedSfovPixelPoint,
	selectedDefectPixelPoint,
	isFirstSelect,
	setIsFirstSelect,
};
useMapSelectionStatusSpy.mockReturnValue(useMapSelectionStatusSpyDefaultParam);

// useResultNameSpy
const useResultNameSpy = vi.spyOn(useResultName, "useResultName");
const resultName = "name";
const toolData = "toolData";
const setResultName = vi.fn();
const useResultNameSpyParam = {
	resultName,
	toolData,
	setResultName,
};
useResultNameSpy.mockReturnValue(useResultNameSpyParam);

// useSelectedDefectSpy
const useSelectedDefectSpy = vi.spyOn(useSelectedDefect, "useSelectedDefect");
const selectedDefect: DefectRecord | undefined = defectRecord;
const setSelectedDefect = vi.fn();
const useSelectedDefectSpyParam = {
	selectedDefect,
	setSelectedDefect,
};
useSelectedDefectSpy.mockReturnValue(useSelectedDefectSpyParam);

// useSFovListOfDisplayedMFovAtAllTimeSpy
const useSFovListOfDisplayedMFovAtAllTimeSpy = vi.spyOn(
	useSFovListOfDisplayedMFovAtAllTime,
	"useSFovListOfDisplayedMFovAtAllTime",
);
const sFovListOfDisplayedMFovAtAllTime = testDataFovs;
const useSFovListOfDisplayedMFovAtAllTimeSpyParam = {
	sFovListOfDisplayedMFovAtAllTime,
};
useSFovListOfDisplayedMFovAtAllTimeSpy.mockReturnValue(
	useSFovListOfDisplayedMFovAtAllTimeSpyParam,
);

// useFovFilterSpy
const testFilter: GridFilterModel = {
	items: [
		{ field: "mfovno", operator: "=", value: "1" },
		{ field: "sfovno", operator: "=", value: "1" },
	],
	logicOperator: GridLogicOperator.And,
};
const testColumns: GridColDef[] = [
	{
		field: "imageid",
		headerName: "Image No",
		type: "number",
		width: 70,
		hideable: false,
	},
	{ field: "defectNum", headerName: "Defect Num", type: "number", width: 80 },
	{ field: "seqno", headerName: "Sequence", type: "number", width: 80 },
	{ field: "areano", headerName: "Area", type: "number", width: 60 },
	{ field: "mfovno", headerName: "mFOV No", type: "number", width: 60 },
	{ field: "sfovno", headerName: "sFOV No", type: "number", width: 60 },
	{ field: "indexX", headerName: "Chip X", type: "number", width: 70 },
	{ field: "indexY", headerName: "Chip Y", type: "number", width: 50 },
	{ field: "coordX", headerName: "Coord X", type: "number", width: 100 },
	{ field: "coordY", headerName: "Coord Y", type: "number", width: 100 },
];
const useFovFilterSpy = vi.spyOn(useFovFilter, "useFovFilter");
const filter = testFilter;
const initFilterData = vi.fn();
const setGridFilterData = vi.fn();
const filterColumns = testColumns;
const filterManagement: GridFilterModel = {
	items: [],
	logicOperator: GridLogicOperator.And,
};
const setFilterManagement = vi.fn();
const useFovFilterSpyParam = {
	filter,
	initFilterData,
	setGridFilterData,
	filterColumns,
	filterManagement,
	setFilterManagement,
};
useFovFilterSpy.mockReturnValue(useFovFilterSpyParam);

// getFovSpy
const controller = new AbortController();
const getFovSpy = vi.spyOn(getFov, "getFov");
getFovSpy.mockResolvedValue({ total: 1, fovs: fetchedFovList });
const query = toPagingQueryParam(
	pagination,
	[],
	toSQLFilter(filter, filterColumns),
);

describe("useFovList", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		fovListAtomSpy.mockReset();
		selectedFovAtomSpy.mockReset();
		useSelectedDefectSpy.mockReset();
		getFovSpy.mockReset();
		useResultNameSpy.mockReset();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("useFovList 初期値がセットされること", async () => {
		fovListAtomSpy.mockReturnValue(testFovList.fovs);
		const { result } = renderHook(() => useFovList(), {
			wrapper,
		});
		expect(result.current.fovList).toStrictEqual(testFovList.fovs);
		expect(result.current.total).toStrictEqual(defaultFovList.total);
		expect(result.current.pagination).toStrictEqual(pagination);
		expect(result.current.selectedFov).toStrictEqual(testSelectedFov);
		expect(result.current.selectedFovListForTraining).toStrictEqual([
			testFovList.fovs[0],
		]);
	});

	test("getFovByFovNo 対象あり", async () => {
		fovListAtomSpy.mockReturnValue(testFovList.fovs);
		const { result } = renderHook(() => useFovList(), {
			wrapper,
		});
		expect(
			result.current.getFovByFovNo(
				testFovList.fovs[1].mfovno,
				testFovList.fovs[1].sfovno,
			),
		).toStrictEqual(testFovList.fovs[1]);
	});

	test("getFovByFovNo 対象なし", async () => {
		fovListAtomSpy.mockReturnValue(testFovList.fovs);
		const { result } = renderHook(() => useFovList(), {
			wrapper,
		});
		expect(
			result.current.getFovByFovNo(
				testFovList.fovs[1].mfovno,
				testFovList.fovs[1].sfovno + 10,
			),
		).toBeUndefined();
	});

	test("useDefaultSelectedSFov 初期値がセットされること", async () => {
		fovListAtomSpy.mockReturnValue([]);
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectSpyParam);
		const { result } = renderHook(() => useDefaultSelectedSFov(), {
			wrapper,
		});
		expect(result.current.hasSelectedSFov).toBeTruthy();
	});

	test("hasSelectedSFov fovListが空の場合", async () => {
		fovListAtomSpy.mockReturnValue([]);
		const selectedDefect: DefectRecord | undefined = undefined;
		useSelectedDefectSpy.mockReturnValue({
			...useSelectedDefectSpyParam,
			selectedDefect,
		});
		selectedFovAtomSpy.mockReturnValue(undefined);
		const { result } = renderHook(() => useDefaultSelectedSFov(), {
			wrapper,
		});

		expect(result.current.hasSelectedSFov).toBeTruthy();
	});

	test("hasSelectedSFov selectedDefect != null の場合", async () => {
		fovListAtomSpy.mockReturnValue(testFovList.fovs);
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectSpyParam);
		const { result } = renderHook(() => useDefaultSelectedSFov(), {
			wrapper,
		});

		expect(result.current.hasSelectedSFov).toBeTruthy();
	});

	test("hasSelectedSFov selectedFov != null の場合", async () => {
		fovListAtomSpy.mockReturnValue(testFovList.fovs);
		const selectedDefect: DefectRecord | undefined = undefined;
		useSelectedDefectSpy.mockReturnValue({
			...useSelectedDefectSpyParam,
			selectedDefect,
		});
		selectedFovAtomSpy.mockReturnValue(testSelectedFov);
		const { result } = renderHook(() => useDefaultSelectedSFov(), {
			wrapper,
		});

		expect(result.current.hasSelectedSFov).toBeTruthy();
	});

	test("hasSelectedSFov fovListが空以外、かつ選択中Defect、Fovがない場合", async () => {
		fovListAtomSpy.mockReturnValue(testFovList.fovs);
		const selectedDefect: DefectRecord | undefined = undefined;
		useSelectedDefectSpy.mockReturnValue({
			...useSelectedDefectSpyParam,
			selectedDefect,
		});
		selectedFovAtomSpy.mockReturnValue(undefined);
		const { result } = renderHook(() => useDefaultSelectedSFov(), {
			wrapper,
		});

		expect(result.current.hasSelectedSFov).toBeFalsy();
	});

	test("initSelectedSFov hasSelectedSFovがtrueの場合は何もしない", async () => {
		fovListAtomSpy.mockReturnValue([]);
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectSpyParam);
		selectedFovAtomSpy.mockReturnValue(testSelectedFov);
		const { result } = renderHook(
			() => {
				const { selectedFov, fovList } = useFovList();
				const { initSelectedSFov } = useDefaultSelectedSFov();
				return {
					selectedFov,
					fovList,
					initSelectedSFov,
				};
			},
			{
				wrapper,
			},
		);

		act(() => {
			result.current.initSelectedSFov(undefined);
		});

		expect(result.current.selectedFov).toStrictEqual(testSelectedFov);
		expect(result.current.fovList).toStrictEqual([]);
		expect(setMfovnoForSEMImage).not.toBeCalled();
		expect(setSfovnoForSEMImage).not.toBeCalled();
		expect(setSelectedChipIndex).not.toBeCalled();
	});

	test("initSelectedSFov hasSelectedSFovがfalse、Default選択Fov指定済、Fov未選択の場合", async () => {
		fovListAtomSpy.mockReturnValue(testFovList.fovs);
		const selectedDefect: DefectRecord | undefined = undefined;
		useSelectedDefectSpy.mockReturnValue({
			...useSelectedDefectSpyParam,
			selectedDefect,
		});
		selectedFovAtomSpy.mockReturnValue(undefined);
		const { result } = renderHook(
			() => {
				const { selectedFov, fovList } = useFovList();
				const { initSelectedSFov } = useDefaultSelectedSFov();
				return {
					selectedFov,
					fovList,
					initSelectedSFov,
				};
			},
			{
				wrapper,
			},
		);

		act(() => {
			result.current.initSelectedSFov(undefined);
		});

		expect(result.current.selectedFov).toStrictEqual(testFovList.fovs[0]);
		expect(result.current.fovList).toStrictEqual(testFovList.fovs);
		expect(setMfovnoForSEMImage).toBeCalledWith(testFovList.fovs[0].mfovno);
		expect(setSfovnoForSEMImage).toBeCalledWith(testFovList.fovs[0].sfovno);
		expect(setSelectedChipIndex).toBeCalledWith(
			new Point(testFovList.fovs[0].indexX, testFovList.fovs[0].indexY),
		);
	});

	test("initSelectedSFov Default選択Fovが未指定かつFov未選択の場合", async () => {
		fovListAtomSpy.mockReturnValue(testFovList.fovs);
		const selectedDefect: DefectRecord | undefined = undefined;
		useSelectedDefectSpy.mockReturnValue({
			...useSelectedDefectSpyParam,
			selectedDefect,
		});
		selectedFovAtomSpy.mockReturnValue(undefined);
		const { result } = renderHook(
			() => {
				const { selectedFov, fovList } = useFovList();
				const { initSelectedSFov } = useDefaultSelectedSFov();
				return {
					selectedFov,
					fovList,
					initSelectedSFov,
				};
			},
			{
				wrapper,
			},
		);

		act(() => {
			result.current.initSelectedSFov(testSelectedFov);
		});

		expect(result.current.selectedFov).toStrictEqual(testFovList.fovs[0]);
		expect(result.current.fovList).toStrictEqual(testFovList.fovs);
		expect(setMfovnoForSEMImage).toBeCalledWith(testFovList.fovs[0].mfovno);
		expect(setSfovnoForSEMImage).toBeCalledWith(testFovList.fovs[0].sfovno);
		expect(setSelectedChipIndex).toBeCalledWith(
			new Point(testFovList.fovs[0].indexX, testFovList.fovs[0].indexY),
		);
	});

	test("useSetSFovList 初期値がセットされること", async () => {
		fovListAtomSpy.mockReturnValue(testFovList.fovs);
		useResultNameSpy.mockReturnValue(useResultNameSpyParam);
		const { result } = renderHook(
			() => {
				const { fovList, total } = useFovList();
				const { sort, columnVisibilityModel } = useSetSFovList();
				return {
					fovList,
					total,
					sort,
					columnVisibilityModel,
				};
			},
			{
				wrapper,
			},
		);
		expect(result.current.sort).toStrictEqual([]);
		expect(result.current.columnVisibilityModel).toBeUndefined();
		expect(result.current.fovList).toStrictEqual(testFovList.fovs);
		expect(result.current.total).toStrictEqual(0);
	});

	test("setSelectedFovImageId 指定imageIdに該当するfovがない", async () => {
		fovListAtomSpy.mockReturnValue(testFovList.fovs);
		useResultNameSpy.mockReturnValue(useResultNameSpyParam);
		const { result } = renderHook(
			() => {
				const { selectedFov, fovList } = useFovList();
				const { setSelectedFovImageId } = useSetSFovList();
				return {
					selectedFov,
					fovList,
					setSelectedFovImageId,
				};
			},
			{
				wrapper,
			},
		);

		act(() => {
			result.current.setSelectedFovImageId(4);
		});

		expect(result.current.selectedFov).toBeUndefined();
		expect(result.current.fovList).toStrictEqual(testFovList.fovs);
		expect(setMfovnoForSEMImage).not.toBeCalled();
		expect(setSfovnoForSEMImage).not.toBeCalled();
		expect(setClickedPoint).not.toBeCalled();
		expect(setSelectedChipIndex).not.toBeCalled();
	});

	test("setSelectedFovImageId 指定imageIdに該当するfovがある", async () => {
		fovListAtomSpy.mockReturnValue(testFovList.fovs);
		useResultNameSpy.mockReturnValue(useResultNameSpyParam);
		const { result } = renderHook(
			() => {
				const { selectedFov, fovList } = useFovList();
				const { setSelectedFovImageId } = useSetSFovList();
				return {
					selectedFov,
					fovList,
					setSelectedFovImageId,
				};
			},
			{
				wrapper,
			},
		);

		act(() => {
			result.current.setSelectedFovImageId(3);
		});

		expect(result.current.selectedFov).toStrictEqual(testFovList.fovs[2]);
		expect(result.current.fovList).toStrictEqual(testFovList.fovs);
		expect(setMfovnoForSEMImage).toBeCalledWith(testFovList.fovs[2].mfovno);
		expect(setSfovnoForSEMImage).toBeCalledWith(testFovList.fovs[2].sfovno);
		expect(setClickedPoint).toBeCalledWith(undefined);
		expect(setSelectedChipIndex).toBeCalledWith(
			new Point(testFovList.fovs[2].indexX, testFovList.fovs[2].indexY),
		);
	});

	test("setSelectedFovImageIdForTraining newSelectedFov == null の場合は何もしない", async () => {
		fovListAtomSpy.mockReturnValue(testFovList.fovs);
		useResultNameSpy.mockReturnValue(useResultNameSpyParam);
		const { result } = renderHook(
			() => {
				const { selectedFov, fovList } = useFovList();
				const { setSelectedFovImageId } = useSetSFovList();
				return {
					selectedFov,
					fovList,
					setSelectedFovImageId,
				};
			},
			{
				wrapper,
			},
		);

		act(() => {
			result.current.setSelectedFovImageId(0);
		});

		expect(result.current.fovList).toStrictEqual(testFovList.fovs);
		expect(setMfovnoForSEMImage).not.toBeCalled();
		expect(setSfovnoForSEMImage).not.toBeCalled();
		expect(setClickedPoint).not.toBeCalled();
		expect(setSelectedChipIndex).not.toBeCalled();
	});

	test("setSelectedFovImageIdForTraining sFov選択設定確認", async () => {
		fovListAtomSpy.mockReturnValue(testFovList.fovs);
		useResultNameSpy.mockReturnValue(useResultNameSpyParam);
		const { result } = renderHook(
			() => {
				const { selectedFov, fovList } = useFovList();
				const { setSelectedFovImageId } = useSetSFovList();
				return {
					selectedFov,
					fovList,
					setSelectedFovImageId,
				};
			},
			{
				wrapper,
			},
		);

		act(() => {
			result.current.setSelectedFovImageId(1);
		});

		expect(result.current.fovList).toStrictEqual(testFovList.fovs);
		expect(setMfovnoForSEMImage).toBeCalledWith(testFovList.fovs[0].mfovno);
		expect(setSfovnoForSEMImage).toBeCalledWith(testFovList.fovs[0].sfovno);
		expect(setClickedPoint).toBeCalledWith(undefined);
		expect(setSelectedChipIndex).toBeCalledWith(
			new Point(testFovList.fovs[0].indexX, testFovList.fovs[0].indexY),
		);
	});

	test("setFetchedFovList resultName.length === 0 の場合は何もしない", async () => {
		fovListAtomSpy.mockReturnValue([]);
		const resultName = "";
		useResultNameSpy.mockReturnValue({ ...useResultNameSpyParam, resultName });
		const { result } = renderHook(
			() => {
				const { total, fovList } = useFovList();
				const { setFetchedFovList } = useSetSFovList();
				return {
					total,
					fovList,
					setFetchedFovList,
				};
			},
			{
				wrapper,
			},
		);

		act(() => {
			result.current.setFetchedFovList();
		});

		expect(getFovSpy).not.toBeCalled();
		expect(result.current.total).toStrictEqual(0);
		expect(result.current.fovList).toStrictEqual([]);
	});

	test("setFetchedFovList getFov エラー発生", async () => {
		fovListAtomSpy.mockReturnValue([]);
		useResultNameSpy.mockReturnValue(useResultNameSpyParam);
		getFovSpy.mockRejectedValue(new Error("not found"));
		const { result } = renderHook(
			() => {
				const { total, fovList } = useFovList();
				const { setFetchedFovList } = useSetSFovList();
				return {
					total,
					fovList,
					setFetchedFovList,
				};
			},
			{
				wrapper,
			},
		);

		act(() => {
			result.current.setFetchedFovList();
		});

		await waitFor(() => {
			expect(result.current.total).toStrictEqual(0);
			expect(result.current.fovList).toStrictEqual([]);
		});
		expect(getFovSpy).toBeCalledWith(resultName, query, controller.signal);
	});

	test("setFetchedFovList getFov 正常終了確認", async () => {
		fovListAtomSpy.mockReturnValue([]);
		useResultNameSpy.mockReturnValue(useResultNameSpyParam);
		getFovSpy.mockReturnValue(
			Promise.resolve({ total: 1, fovs: fetchedFovList }),
		);
		const { result } = renderHook(
			() => {
				const { total, fovList } = useFovList();
				const { setFetchedFovList } = useSetSFovList();
				return {
					total,
					fovList,
					setFetchedFovList,
				};
			},
			{
				wrapper,
			},
		);

		act(() => {
			result.current.setFetchedFovList();
		});

		await waitFor(() => {
			expect(result.current.total).toStrictEqual(1);
			expect(result.current.fovList).toStrictEqual(fetchedFovList);
		});
		expect(getFovSpy).toBeCalledWith(resultName, query, controller.signal);
	});
});
