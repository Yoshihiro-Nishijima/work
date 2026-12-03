import { cleanup, renderHook } from "@testing-library/react";
import { Provider as wrapper } from "jotai";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import { useClippingItem } from "~/features/defect-list/hooks/useClippingItem";
import * as useDefect from "~/features/defect-list/hooks/useDefect";
import * as useFixedSizeGridProp from "~/features/defect-list/hooks/useFixedSizeGridProp";
import type {
	DefectRecord,
	FixedImgDataType,
} from "~/features/defect-list/types";
import * as useSelectedDefect from "~/features/misc/hooks/useSelectedDefect";

const useDefectSpy = vi.spyOn(useDefect, "useDefect");
const useDefectSpyDefault = {
	total: 0,
	defectList: [],
	sort: [],
	filter: undefined,
	pagination: { pageSize: 10000, page: 0 },
	setPagination: vi.fn(),
	setSort: vi.fn(),
	setFilter: vi.fn(),
	setDefect: vi.fn(),
};
const defectDefault = {
	topLeftX: 0,
	topLeftY: 0,
	bottomRightX: 0,
	bottomRightY: 0,
	defectClass: 0,
	gray: 0,
	grayDiff: 0,
	width: 0,
	height: 0,
	layers: [],
	caughtBy: 0,
	chipX: 0,
	chipY: 0,
	defectNo: 0,
	area: 0,
};
const defectList: DefectRecord[] = [
	{
		defectId: 4444,
		src: "/results/resultName/2/9-29-defect.png",
		coordX: 3224245.688,
		coordY: 7635724.192,
		abnormality: 8.6092,
		mFOVno: 2,
		sFOVno: 9,
		...defectDefault,
	},
	{
		defectId: 4445,
		src: "/results/resultName/2/9-30-defect.png",
		coordX: 3224245.688,
		coordY: 7635724.192,
		abnormality: 8.6092,
		mFOVno: 2,
		sFOVno: 9,
		...defectDefault,
	},
	{
		defectId: 4446,
		src: "/results/resultName/2/9-31-defect.png",
		coordX: 3224245.688,
		coordY: 7635724.192,
		abnormality: 8.6092,
		mFOVno: 2,
		sFOVno: 9,
		...defectDefault,
	},
	{
		defectId: 4447,
		src: "/results/resultName/2/9-32-defect.png",
		coordX: 3224245.688,
		coordY: 7635724.192,
		abnormality: 8.6092,
		mFOVno: 2,
		sFOVno: 9,
		...defectDefault,
	},
];
const useSelectedDefectSpy = vi.spyOn(useSelectedDefect, "useSelectedDefect");
const useSelectedDefectSpyDefault = {
	selectedDefect: undefined,
	setSelectedDefect: vi.fn(),
};
const useFixedSizeGridPropSpy = vi.spyOn(
	useFixedSizeGridProp,
	"useFixedSizeGridProp",
);
const useFixedSizeGridPropDefault = {
	columnCount: 0,
	rowCount: 0,
	gridWidth: 0,
	gridHeight: 0,
	dynamicColumnWidth: 170,
	dynamicRowHeight: 200,
	setColumnCount: vi.fn(),
	setRowCount: vi.fn(),
	setGridSize: vi.fn(),
	setDynamicColumnWidth: vi.fn(),
	setDynamicRowHeight: vi.fn(),
};
const expectedClippingItem: FixedImgDataType[][] = [
	[
		{
			id: 4444,
			img: "/results/resultName/2/9-29-defect.png",
			coordX: 3224245.688,
			coordY: 7635724.192,
			abnormality: 8.6092,
			mFOVNo: 2,
			sFOVNo: 9,
			selectmode: 0,
			imgborder: 5,
			imgbordercolor: "silver",
			chipX: 0,
			chipY: 0,
			No: 0,
		},
		{
			id: 4445,
			img: "/results/resultName/2/9-30-defect.png",
			coordX: 3224245.688,
			coordY: 7635724.192,
			abnormality: 8.6092,
			mFOVNo: 2,
			sFOVNo: 9,
			selectmode: 0,
			imgborder: 5,
			imgbordercolor: "silver",
			chipX: 0,
			chipY: 0,
			No: 1,
		},
		{
			id: 4446,
			img: "/results/resultName/2/9-31-defect.png",
			coordX: 3224245.688,
			coordY: 7635724.192,
			abnormality: 8.6092,
			mFOVNo: 2,
			sFOVNo: 9,
			selectmode: 0,
			imgborder: 5,
			imgbordercolor: "blue",
			chipX: 0,
			chipY: 0,
			No: 2,
		},
	],
	[
		{
			id: 4447,
			img: "/results/resultName/2/9-32-defect.png",
			coordX: 3224245.688,
			coordY: 7635724.192,
			abnormality: 8.6092,
			mFOVNo: 2,
			sFOVNo: 9,
			selectmode: 0,
			imgborder: 5,
			imgbordercolor: "silver",
			chipX: 0,
			chipY: 0,
			No: 3,
		},
	],
];

describe("useClippingItem", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});
	test("clippingItemの初期値確認 ", () => {
		useDefectSpy.mockReturnValue(useDefectSpyDefault);
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectSpyDefault);
		useFixedSizeGridPropSpy.mockReturnValue(useFixedSizeGridPropDefault);

		const { result } = renderHook(() => useClippingItem(), {
			wrapper,
		});

		expect(result.current.clippingItem).toStrictEqual([]);
	});

	test("clippingItem更新確認 ", () => {
		useDefectSpy.mockReturnValue({
			...useDefectSpyDefault,
			defectList,
			total: defectList.length,
		});
		useSelectedDefectSpy.mockReturnValue({
			...useSelectedDefectSpyDefault,
			selectedDefect: defectList[2],
		});
		useFixedSizeGridPropSpy.mockReturnValue({
			...useFixedSizeGridPropDefault,
			columnCount: 3,
			rowCount: 2,
		});

		const { result } = renderHook(() => useClippingItem(), {
			wrapper,
		});

		expect(result.current.clippingItem).toStrictEqual(expectedClippingItem);
	});

	test("clippingItem更新確認 defectList空", () => {
		// 一旦格納
		useDefectSpy.mockReturnValue({
			...useDefectSpyDefault,
			defectList,
			total: defectList.length,
		});
		useSelectedDefectSpy.mockReturnValue({
			...useSelectedDefectSpyDefault,
			selectedDefect: defectList[2],
		});
		useFixedSizeGridPropSpy.mockReturnValue({
			...useFixedSizeGridPropDefault,
			columnCount: 3,
			rowCount: 2,
		});

		const { result, rerender } = renderHook(() => useClippingItem(), {
			wrapper,
		});
		expect(result.current.clippingItem).toStrictEqual(expectedClippingItem);

		// defectList を空にする
		useDefectSpy.mockReturnValue(useDefectSpyDefault);
		rerender();
		expect(result.current.clippingItem).toStrictEqual([]);
	});
});
