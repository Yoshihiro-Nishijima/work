import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import * as useDefect from "~/features/info-and-defect/hooks/useDefect";
import { useDefectImage } from "~/features/s-fov-image/hooks/useDefectImage";

const useDefectSpy = vi.spyOn(useDefect, "useDefect");
const defectList = [
	{
		defectId: 1,
		topLeftX: 2470,
		topLeftY: 4156,
		bottomRightX: 2490,
		bottomRightY: 4239,
		abnormality: 8.482,
		defectClass: 0,
		gray: 211,
		grayDiff: 67,
		layers: [],
		width: 42,
		height: 168,
		caughtBy: 1,
		src: "sfov-thumbnail-clip.png",
		coordX: 254524,
		coordY: 3689585,
		chipX: 4,
		chipY: 0,
		mFOVno: 1,
		sFOVno: 1,
		defectNo: 1,
		area: 1,
	},
];
const defaultUseDefect = {
	total: 0,
	defectList,
	selectedDefect: undefined,
	filteredDefects: [],
	setSelectedDefect: vi.fn(),
	setFilteredDefects: vi.fn(),
	updateTestRunDefect: vi.fn(),
	setDefect: vi.fn(),
};

describe("useDefectImage", () => {
	/**
	 * useDefectImageでは 内部で HTMLImageElementを扱っているが
	 * 外部から 内部の onLoad イベントを発火させることはできないので
	 * それ以外のケースのみ確認する
	 */

	afterEach(() => {
		cleanup();
		vi.resetAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("useDefectImage defectList なし)", async () => {
		useDefectSpy.mockReturnValue({ ...defaultUseDefect, defectList: [] });

		const { result } = renderHook(() => useDefectImage("defect.bmp"), {});
		await waitFor(() => {
			expect(result.current.defectImgURL).toBeUndefined();
			expect(result.current.size).toStrictEqual({ width: 0, height: 0 });
		});
	});

	test("useDefectImage defectImageURL なし)", async () => {
		useDefectSpy.mockReturnValue(defaultUseDefect);

		const { result } = renderHook(() => useDefectImage(""), {});
		await waitFor(() => {
			expect(result.current.defectImgURL).toBeUndefined();
			expect(result.current.size).toStrictEqual({ width: 0, height: 0 });
		});
	});
});
