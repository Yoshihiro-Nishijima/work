import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import * as useModel from "~/features/misc/hooks/useModel";
import * as getSegmentationImageList from "~/features/segmentation-image-list/api/getSegmentationImageList";
import { useSegmentationImageList } from "~/features/segmentation-image-list/hooks/useSegmentationImageList";
import type { SegmentationImage } from "~/features/segmentation-image-list/types";

const mockReturnSegmentationImageList = [
	"001_0001_0000001_001_lbl.png",
	"001_0001_0000001_002_lbl.png",
	"001_0001_0000002_001_lbl.png",
	"001_0001_0000002_002_lbl.png",
	"001_0002_0000001_001_lbl.png",
	"001_0002_0000001_002_lbl.png",
	"002_0001_0000001_001_lbl.png",
	"002_0001_0000001_002_lbl.png",
];

const testSegmentationImageList: SegmentationImage[] = [
	{ trainingImageNo: 1, resultNo: 1, areaNo: 1, mfovNo: 1, sfovNo: 1 },
	{ trainingImageNo: 2, resultNo: 1, areaNo: 1, mfovNo: 1, sfovNo: 2 },
	{ trainingImageNo: 3, resultNo: 1, areaNo: 1, mfovNo: 2, sfovNo: 1 },
	{ trainingImageNo: 4, resultNo: 1, areaNo: 1, mfovNo: 2, sfovNo: 2 },
	{ trainingImageNo: 5, resultNo: 1, areaNo: 2, mfovNo: 1, sfovNo: 1 },
	{ trainingImageNo: 6, resultNo: 1, areaNo: 2, mfovNo: 1, sfovNo: 2 },
	{ trainingImageNo: 7, resultNo: 2, areaNo: 1, mfovNo: 1, sfovNo: 1 },
	{ trainingImageNo: 8, resultNo: 2, areaNo: 1, mfovNo: 1, sfovNo: 2 },
];

const useModelSpy = vi.spyOn(useModel, "useModel");
const modelName = "modelName";
const useModelSpyDefault = {
	model: modelName,
	setModel: vi.fn(),
};

const getSegmentationImageListSpy = vi.spyOn(
	getSegmentationImageList,
	"getSegmentationImageList",
);
const controller = new AbortController();

const testPagination = {
	pageSize: 50,
	page: 2,
};

describe("useSegmentationImageList", () => {
	afterEach(() => {
		cleanup();
		vi.resetAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("useSegmentationImageList プロパティの初期値確認", () => {
		const { result } = renderHook(() => useSegmentationImageList(), {
			wrapper,
		});

		expect(result.current.modelName).toEqual("");
		expect(result.current.total).toEqual(0);
		expect(result.current.imageList).toEqual([]);
		expect(result.current.pagination).toStrictEqual({
			pageSize: 100000,
			page: 0,
		});
		expect(result.current.selectedFov).toBeUndefined();
	});

	test("useSegmentationImageList pagination更新確認", () => {
		useModelSpy.mockReturnValue(useModelSpyDefault);
		getSegmentationImageListSpy.mockReturnValue(
			Promise.resolve(mockReturnSegmentationImageList),
		);

		const { result } = renderHook(() => useSegmentationImageList(), {
			wrapper,
		});

		act(() => {
			result.current.setPagination(testPagination);
		});

		expect(result.current.pagination).toStrictEqual(testPagination);
	});

	test("useSegmentationImageList modelNameが空の場合、getSegmentationImageListが呼ばれず、total、imageList、selectedFovが更新されないこと", async () => {
		useModelSpy.mockReturnValue({ ...useModelSpyDefault, model: "" });
		getSegmentationImageListSpy.mockReturnValue(
			Promise.resolve(mockReturnSegmentationImageList),
		);

		const { result } = renderHook(() => useSegmentationImageList(), {
			wrapper,
		});

		await waitFor(() => {
			expect(getSegmentationImageListSpy).not.toBeCalled();
			expect(result.current.total).toEqual(0);
			expect(result.current.imageList).toEqual([]);
			expect(result.current.selectedFov).toBeUndefined();
		});
	});

	test("useSegmentationImageList getSegmentationImageListがエラーの場合、total、imageList、selectedFovが更新されないこと", async () => {
		useModelSpy.mockReturnValue(useModelSpyDefault);
		getSegmentationImageListSpy.mockReturnValue(
			Promise.reject(new Error("fail")),
		);

		const { result } = renderHook(() => useSegmentationImageList(), {
			wrapper,
		});

		await waitFor(() => {
			expect(getSegmentationImageListSpy).toBeCalledWith(
				modelName,
				controller.signal,
			);
			expect(result.current.total).toEqual(0);
			expect(result.current.imageList).toEqual([]);
			expect(result.current.selectedFov).toBeUndefined();
		});
	});

	test("useSegmentationImageList getSegmentationImageListが正常の場合、取得結果をセットする", async () => {
		useModelSpy.mockReturnValue(useModelSpyDefault);
		getSegmentationImageListSpy.mockReturnValue(
			Promise.resolve(mockReturnSegmentationImageList),
		);

		const { result } = renderHook(() => useSegmentationImageList(), {
			wrapper,
		});

		await waitFor(() => {
			expect(getSegmentationImageListSpy).toBeCalledWith(
				modelName,
				controller.signal,
			);
			expect(result.current.total).toEqual(testSegmentationImageList.length);
			expect(result.current.imageList).toEqual(testSegmentationImageList);
			expect(result.current.selectedFov).toEqual(testSegmentationImageList[0]);
		});
	});

	test("useSegmentationImageList getSegmentationImageListの取得結果が0件の場合、selectedFovを更新しない", async () => {
		useModelSpy.mockReturnValue(useModelSpyDefault);
		getSegmentationImageListSpy.mockResolvedValue([]);

		const { result } = renderHook(() => useSegmentationImageList(), {
			wrapper,
		});

		await waitFor(() => {
			expect(getSegmentationImageListSpy).toBeCalledWith(
				modelName,
				controller.signal,
			);
			expect(result.current.total).toEqual(0);
			expect(result.current.imageList).toEqual([]);
			expect(result.current.selectedFov).toBeUndefined();
		});
	});

	test("setSelectedFovNo 引数:sfovnoがimageListのtrainingImageNoと一致しない場合、selectedFovを更新しない", async () => {
		useModelSpy.mockReturnValue(useModelSpyDefault);
		getSegmentationImageListSpy.mockReturnValue(
			Promise.resolve(mockReturnSegmentationImageList),
		);

		const { result } = renderHook(() => useSegmentationImageList(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.imageList).toEqual(testSegmentationImageList);
			expect(result.current.selectedFov).toEqual(testSegmentationImageList[0]);
		});

		act(() => {
			result.current.setSelectedFovNo(9);
		});

		await waitFor(() => {
			expect(result.current.selectedFov).toEqual(testSegmentationImageList[0]);
		});
	});

	test("setSelectedFovNo 引数:sfovnoがimageListのtrainingImageNoと一致する場合、selectedFovを更新する", async () => {
		useModelSpy.mockReturnValue(useModelSpyDefault);
		getSegmentationImageListSpy.mockReturnValue(
			Promise.resolve(mockReturnSegmentationImageList),
		);

		const { result } = renderHook(() => useSegmentationImageList(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.imageList).toEqual(testSegmentationImageList);
			expect(result.current.selectedFov).toEqual(testSegmentationImageList[0]);
		});

		act(() => {
			result.current.setSelectedFovNo(5);
		});

		await waitFor(() => {
			expect(result.current.selectedFov).toEqual(testSegmentationImageList[4]);
		});
	});
});
