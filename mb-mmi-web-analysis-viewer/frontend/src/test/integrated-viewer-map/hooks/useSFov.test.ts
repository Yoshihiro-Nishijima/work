import { GridLogicOperator } from "@mui/x-data-grid-pro";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import { useSFov } from "~/features/integrated-viewer-map/hooks/useSFov";
import type { Filter, Sort } from "~/features/job-manager-info/types";
import * as useIdw from "~/features/map/hooks/useIdw";
import * as useMfovnoForSEMImage from "~/features/map/hooks/useMfovnoForSEMImage";
import * as useSfovnoForSEMImage from "~/features/map/hooks/useSfovnoForSEMImage";
import { resultNameAtom } from "~/features/misc/hooks/useResultName";
import { toPagingQueryParam } from "~/features/misc/types/pagingQueryParam";
import * as useSEMImage from "~/features/s-fov-image/hooks/useSEMImage";
import * as getFov from "~/features/s-fov-list/api/getFov";
import type { Fov } from "~/features/s-fov-list/types";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

const useIdwSpy = vi.spyOn(useIdw, "useIdw");
const fovSizeX = 200;
const fovSizeY = 200;
const getSFovSize = vi.fn().mockReturnValue({ x: fovSizeX, y: fovSizeY });
const useIdwSpyDefault = {
	idw: undefined,
	toIdwChipIndex: vi.fn(),
	toDrawChipIndex: vi.fn(),
	calcDrawChipIndex: vi.fn(),
	toDrawChipPoint: vi.fn(),
	getMFovPixSize: vi.fn(),
	getSFovPixSize: vi.fn(),
	getSFovSize,
};
const semSize = { width: fovSizeX, height: fovSizeY };

const resultNameAtomSpy = vi.spyOn(resultNameAtom, "read");
const resultName = "result-name";
resultNameAtomSpy.mockReturnValue(resultName);

const useMfovnoForSEMImageSpy = vi.spyOn(
	useMfovnoForSEMImage,
	"useMfovnoForSEMImage",
);
const mfovnoForSEMImage: number | undefined = undefined;
const setMfovnoForSEMImage = vi.fn();
const useMfovnoForSEMImageSpyDefault = {
	mfovnoForSEMImage,
	setMfovnoForSEMImage,
};
useMfovnoForSEMImageSpy.mockReturnValue(useMfovnoForSEMImageSpyDefault);

const useSfovnoForSEMImageSpy = vi.spyOn(
	useSfovnoForSEMImage,
	"useSfovnoForSEMImage",
);
const sfovnoForSEMImage: number | undefined = undefined;
const setSfovnoForSEMImage = vi.fn();
const initSFovViewSEMImageInfo = vi.fn();
const useSfovnoForSEMImageSpyDefault = {
	sfovnoForSEMImage,
	setSfovnoForSEMImage,
	initSFovViewSEMImageInfo,
};
useSfovnoForSEMImageSpy.mockReturnValue(useSfovnoForSEMImageSpyDefault);

const multipleFovList: Fov[] = [
	{
		imageid: 2,
		defectNum: 4,
		seqno: 1,
		areano: 1,
		mfovno: 1,
		sfovno: 3,
		indexX: 3,
		indexY: 2,
		coordX: 1300,
		coordY: 1300,
	},
	{
		imageid: 3,
		defectNum: 4,
		seqno: 1,
		areano: 1,
		mfovno: 1,
		sfovno: 3,
		indexX: 3,
		indexY: 2,
		coordX: 1300,
		coordY: 1300,
	},
];

const testFov: Fov[] = [
	{
		imageid: 3,
		defectNum: 4,
		seqno: 1,
		areano: 1,
		mfovno: 1,
		sfovno: 3,
		indexX: 3,
		indexY: 2,
		coordX: 1300,
		coordY: 1300,
	},
];

const initChipX = 6;
const initChipY = 5;
const initSFovX = 1000;
const initSFovY = 2000;
const sFovHalfWidth = 100;
const sFovHalfHeight = 100;
const testChipX = 3;
const testChipY = 2;
const testSFovX = 1305;
const testSFovY = 1295;

const controller = new AbortController();
const pagination = { pageSize: 1, page: 0 };
const sort: Sort[] = [{ field: "imageid", direction: "asc" }];
const filter: Filter | undefined = {
	items: [
		{ field: "indexX", operator: "=", value: testChipX },
		{ field: "indexY", operator: "=", value: testChipY },
		{ field: "coordX", operator: ">=", value: testSFovX - sFovHalfWidth },
		{ field: "coordX", operator: "<=", value: testSFovX + sFovHalfWidth },
		{ field: "coordY", operator: ">=", value: testSFovY - sFovHalfHeight },
		{ field: "coordY", operator: "<=", value: testSFovY + sFovHalfHeight },
	],
	logicOperator: GridLogicOperator.And,
};
const query = toPagingQueryParam(pagination, sort, filter);
const getFovSpy = vi.spyOn(getFov, "getFov");

const useSEMImageValueSpy = vi.spyOn(useSEMImage, "useSEMImageValue");
const useSetSEMImageSpy = vi.spyOn(useSEMImage, "useSetSEMImage");
const setCoord = vi.fn();
useSetSEMImageSpy.mockReturnValue({
	setChipIndex: vi.fn(),
	setFovNo: vi.fn(),
	setCoord,
	reset: vi.fn(),
});

describe("useSFov", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		useIdwSpy.mockReset();
		getFovSpy.mockReset();
		useSEMImageValueSpy.mockReset();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("render後のstateの確認", () => {
		useIdwSpy.mockReturnValue(useIdwSpyDefault);
		useSEMImageValueSpy.mockReturnValue({ coordX: 100, coordY: 100 });
		const { result } = renderHook(() => useSFov(), {
			wrapper,
		});
		expect(result.current.chipX).toEqual(0);
		expect(result.current.chipY).toEqual(0);
		expect(result.current.sFovX).toEqual(0);
		expect(result.current.sFovX).toEqual(0);

		expect(result.current.notFoundSFov).toBeFalsy();
		expect(result.current.isSpecifiedCoordInSFov).toBeFalsy();
	});

	test("setChipX, setChipY, setSFovX, setSFovY 値設定", async () => {
		useIdwSpy.mockReturnValue(useIdwSpyDefault);
		useSEMImageValueSpy.mockReturnValue({ coordX: 100, coordY: 100 });
		const { result } = renderHook(() => useSFov(), {
			wrapper,
		});
		act(() => {
			result.current.setChipX(initChipX);
			result.current.setChipY(initChipY);
			result.current.setSFovX(initSFovX);
			result.current.setSFovY(initSFovY);
		});
		await waitFor(() => {
			expect(result.current.chipX).toEqual(initChipX);
			expect(result.current.chipY).toEqual(initChipY);
			expect(result.current.sFovX).toEqual(initSFovX);
			expect(result.current.sFovY).toEqual(initSFovY);
			expect(result.current.notFoundSFov).toBeFalsy();
			expect(result.current.isSpecifiedCoordInSFov).toBeFalsy();
		});
	});

	test("setMfovnoAndSfovno getSFovSizeがundefinedだった場合", async () => {
		useIdwSpy.mockReturnValue({
			...useIdwSpyDefault,
			getSFovSize: vi.fn(() => undefined),
		});
		useSEMImageValueSpy.mockReturnValue({ coordX: 100, coordY: 100 });
		const { result } = renderHook(() => useSFov(), {
			wrapper,
		});

		act(() => {
			result.current.setChipX(testChipX);
			result.current.setChipY(testChipY);
			result.current.setSFovX(testSFovX);
			result.current.setSFovY(testSFovY);
		});

		await act(async () => {
			await expect(result.current.setMfovnoAndSfovno()).resolves.toBeFalsy();
		});
		await waitFor(() => {
			expect(getFovSpy).not.toBeCalled();
			expect(setMfovnoForSEMImage).not.toBeCalled();
			expect(setSfovnoForSEMImage).not.toBeCalled();
			expect(setCoord).not.toBeCalled();

			expect(result.current.notFoundSFov).toBeTruthy();
			expect(result.current.isSpecifiedCoordInSFov).toBeFalsy();
		});
	});

	test("setMfovnoAndSfovno getFovがエラーだった場合", async () => {
		useIdwSpy.mockReturnValue(useIdwSpyDefault);
		getFovSpy.mockRejectedValue(new Error("fail"));
		useSEMImageValueSpy.mockReturnValue({ coordX: 100, coordY: 100 });

		const { result } = renderHook(() => useSFov(), {
			wrapper,
		});

		act(() => {
			result.current.setChipX(testChipX);
			result.current.setChipY(testChipY);
			result.current.setSFovX(testSFovX);
			result.current.setSFovY(testSFovY);
		});

		await act(async () => {
			await expect(result.current.setMfovnoAndSfovno()).rejects.toEqual(
				"getFov fetch fail.",
			);
		});

		await waitFor(() => {
			expect(getFovSpy).toBeCalledWith(resultName, query, controller.signal);
			expect(setMfovnoForSEMImage).not.toBeCalled();
			expect(setSfovnoForSEMImage).not.toBeCalled();
			expect(setCoord).not.toBeCalled();

			expect(result.current.notFoundSFov).toBeFalsy();
			expect(result.current.isSpecifiedCoordInSFov).toBeFalsy();
		});
	});

	test("setMfovnoAndSfovno getFovの結果が空だった場合", async () => {
		useIdwSpy.mockReturnValue(useIdwSpyDefault);
		getFovSpy.mockResolvedValue({ total: 0, fovs: [] });
		useSEMImageValueSpy.mockReturnValue({ coordX: 100, coordY: 100 });

		const { result } = renderHook(() => useSFov(), {
			wrapper,
		});

		act(() => {
			result.current.setChipX(testChipX);
			result.current.setChipY(testChipY);
			result.current.setSFovX(testSFovX);
			result.current.setSFovY(testSFovY);
		});

		await act(async () => {
			await expect(result.current.setMfovnoAndSfovno()).resolves.toBeFalsy();
		});

		await waitFor(() => {
			expect(getFovSpy).toBeCalledWith(resultName, query, controller.signal);
			expect(setMfovnoForSEMImage).not.toBeCalled();
			expect(setSfovnoForSEMImage).not.toBeCalled();
			expect(setCoord).not.toBeCalled();

			expect(result.current.notFoundSFov).toBeTruthy();
			expect(result.current.isSpecifiedCoordInSFov).toBeFalsy();
		});
	});

	test("setMfovnoAndSfovno getFovから結果が取得できた場合、mfovno、sfovnoを設定する", async () => {
		useIdwSpy.mockReturnValue(useIdwSpyDefault);
		getFovSpy.mockReturnValue(
			Promise.resolve({
				total: testFov.length,
				fovs: testFov,
			}),
		);
		useSEMImageValueSpy.mockReturnValue({ coordX: 100, coordY: 100 });

		const { result } = renderHook(() => useSFov(), {
			wrapper,
		});

		act(() => {
			result.current.setChipX(testChipX);
			result.current.setChipY(testChipY);
			result.current.setSFovX(testSFovX);
			result.current.setSFovY(testSFovY);
		});

		await act(async () => {
			await expect(result.current.setMfovnoAndSfovno()).resolves.toBeTruthy();
		});

		await waitFor(() => {
			expect(getFovSpy).toBeCalledWith(resultName, query, controller.signal);
			expect(setMfovnoForSEMImage).toBeCalledWith(testFov[0].mfovno);
			expect(setSfovnoForSEMImage).toBeCalledWith(testFov[0].sfovno);
			expect(setCoord).toBeCalledWith(testFov[0].coordX, testFov[0].coordY);

			expect(result.current.notFoundSFov).toBeFalsy();
			expect(result.current.isSpecifiedCoordInSFov).toBeTruthy();
		});
	});

	test("setMfovnoAndSfovno getFovの結果が複数存在した場合、取得したリストの先頭のmfovno、sfovnoを設定する", async () => {
		useIdwSpy.mockReturnValue(useIdwSpyDefault);
		getFovSpy.mockReturnValue(
			Promise.resolve({ total: multipleFovList.length, fovs: multipleFovList }),
		);
		useSEMImageValueSpy.mockReturnValue({ coordX: 100, coordY: 100 });
		const { result } = renderHook(() => useSFov(), {
			wrapper,
		});
		result.current.setChipX(testChipX);
		result.current.setChipY(testChipY);
		result.current.setSFovX(testSFovX);
		result.current.setSFovY(testSFovY);

		await expect(result.current.setMfovnoAndSfovno()).resolves.toBeTruthy();

		await waitFor(() => {
			expect(getFovSpy).toBeCalledWith(resultName, query, controller.signal);
			expect(setMfovnoForSEMImage).toBeCalledWith(testFov[0].mfovno);
			expect(setSfovnoForSEMImage).toBeCalledWith(testFov[0].sfovno);
			expect(setCoord).toBeCalledWith(testFov[0].coordX, testFov[0].coordY);

			expect(result.current.notFoundSFov).toBeFalsy();
			expect(result.current.isSpecifiedCoordInSFov).toBeTruthy();
		});
	});

	test("setMfovnoAndSfovno 座標更新時に notFoundSFov をfalseにする", async () => {
		useIdwSpy.mockReturnValue(useIdwSpyDefault);
		// 最初の1回は取得結果なし２回目以降はあり
		getFovSpy
			.mockReturnValue(
				Promise.resolve({
					total: multipleFovList.length,
					fovs: multipleFovList,
				}),
			)
			.mockReturnValueOnce(Promise.resolve({ total: 0, fovs: [] }));
		useSEMImageValueSpy.mockReturnValue({ coordX: 100, coordY: 100 });
		const { result, rerender } = renderHook(() => useSFov(), {
			wrapper,
		});
		// 1回目は getFov取得結果なしで、notFoundSFov=True
		await act(async () => {
			await expect(result.current.setMfovnoAndSfovno()).resolves.toBeFalsy();
		});

		await waitFor(() => {
			expect(getFovSpy).toBeCalled();
			expect(setMfovnoForSEMImage).not.toBeCalled();
			expect(setSfovnoForSEMImage).not.toBeCalled();
			expect(setCoord).not.toBeCalled();

			expect(result.current.notFoundSFov).toBeTruthy();
			expect(result.current.isSpecifiedCoordInSFov).toBeFalsy();
		});

		act(() => {
			result.current.setChipX(testChipX);
		});
		// 座標更新で setMfovnoAndSfovno を実行
		// 2回目は getFov取得結果ありで、notFoundSFov=False
		rerender;
		await waitFor(() => {
			expect(result.current.chipX).toEqual(testChipX);
			expect(result.current.notFoundSFov).toBeFalsy();
			expect(result.current.isSpecifiedCoordInSFov).toBeFalsy();
		});
	});

	test("setIsSpecifiedCoordInSelectedSFov sfovSizeがnullの場合、isSpecifiedCoordInSFovをfalseにする", async () => {
		useIdwSpy.mockReturnValue({
			...useIdwSpyDefault,
			getSFovSize: vi.fn(() => undefined),
		});
		useSEMImageValueSpy.mockReturnValue({ coordX: 100, coordY: 100 });
		const { result } = renderHook(() => useSFov(), {
			wrapper,
		});

		act(() => {
			result.current.setIsSpecifiedCoordInSelectedSFov(1, 1, 1, 1);
		});

		await waitFor(() => {
			expect(result.current.isSpecifiedCoordInSFov).toBeFalsy();
			expect(setCoord).not.toBeCalled();
		});
	});

	test("setIsSpecifiedCoordInSelectedSFov indexXとchipXが不一致の場合、isSpecifiedCoordInSFovをfalseにする", async () => {
		useIdwSpy.mockReturnValue(useIdwSpyDefault);
		useSEMImageValueSpy.mockReturnValue({ coordX: 100, coordY: 100 });
		const { result } = renderHook(() => useSFov(), {
			wrapper,
		});

		act(() => {
			result.current.setChipX(1);
			result.current.setIsSpecifiedCoordInSelectedSFov(0, 1, 1, 1);
		});

		await waitFor(() => {
			expect(result.current.isSpecifiedCoordInSFov).toBeFalsy();
			expect(setCoord).not.toBeCalled();
		});
	});

	test("setIsSpecifiedCoordInSelectedSFov indexYchipYが不一致の場合、isSpecifiedCoordInSFovをfalseにする", async () => {
		useIdwSpy.mockReturnValue(useIdwSpyDefault);
		useSEMImageValueSpy.mockReturnValue({ coordX: 100, coordY: 100 });
		const { result } = renderHook(() => useSFov(), {
			wrapper,
		});

		act(() => {
			result.current.setChipX(1);
			result.current.setChipY(5);
			result.current.setIsSpecifiedCoordInSelectedSFov(1, 1, 1, 1);
		});

		await waitFor(() => {
			expect(result.current.isSpecifiedCoordInSFov).toBeFalsy();
			expect(setCoord).not.toBeCalled();
		});
	});

	test("setIsSpecifiedCoordInSelectedSFov Chip内座標xがsFov範囲外(左端超過)の場合、isSpecifiedCoordInSFovをfalseにする", async () => {
		useIdwSpy.mockReturnValue(useIdwSpyDefault);
		useSEMImageValueSpy.mockReturnValue({ coordX: 100, coordY: 100 });
		const { result } = renderHook(() => useSFov(), {
			wrapper,
		});

		act(() => {
			result.current.setChipX(1);
			result.current.setChipY(1);
			result.current.setSFovX(100);
			result.current.setIsSpecifiedCoordInSelectedSFov(1, 1, 1000, 1000);
		});

		await waitFor(() => {
			expect(result.current.isSpecifiedCoordInSFov).toBeFalsy();
			expect(setCoord).not.toBeCalled();
		});
	});

	test("setIsSpecifiedCoordInSelectedSFov Chip内座標xがsFov範囲外(右端超過)の場合、isSpecifiedCoordInSFovをfalseにする", async () => {
		useIdwSpy.mockReturnValue(useIdwSpyDefault);
		useSEMImageValueSpy.mockReturnValue({ coordX: 100, coordY: 100 });
		const { result } = renderHook(() => useSFov(), {
			wrapper,
		});

		act(() => {
			result.current.setChipX(1);
			result.current.setChipY(1);
			result.current.setSFovX(1000);
			result.current.setIsSpecifiedCoordInSelectedSFov(1, 1, 200, 200);
		});

		await waitFor(() => {
			expect(result.current.isSpecifiedCoordInSFov).toBeFalsy();
			expect(setCoord).not.toBeCalled();
		});
	});

	test("setIsSpecifiedCoordInSelectedSFov Chip内座標yがsFov範囲外(上端超過)の場合、isSpecifiedCoordInSFovをfalseにする", async () => {
		useIdwSpy.mockReturnValue(useIdwSpyDefault);
		useSEMImageValueSpy.mockReturnValue({ coordX: 100, coordY: 100 });
		const { result } = renderHook(() => useSFov(), {
			wrapper,
		});

		act(() => {
			result.current.setChipX(1);
			result.current.setChipY(1);
			result.current.setSFovX(55);
			result.current.setSFovY(-100);
			result.current.setIsSpecifiedCoordInSelectedSFov(1, 1, 100, 100);
		});

		await waitFor(() => {
			expect(result.current.isSpecifiedCoordInSFov).toBeFalsy();
			expect(setCoord).not.toBeCalled();
		});
	});

	test("setIsSpecifiedCoordInSelectedSFov Chip内座標yがsFov範囲外(下端超過)の場合、isSpecifiedCoordInSFovをfalseにする", async () => {
		useIdwSpy.mockReturnValue(useIdwSpyDefault);
		useSEMImageValueSpy.mockReturnValue({ coordX: 100, coordY: 100 });
		const { result } = renderHook(() => useSFov(), {
			wrapper,
		});

		act(() => {
			result.current.setChipX(1);
			result.current.setChipY(1);
			result.current.setSFovX(55);
			result.current.setSFovY(1000);
			result.current.setIsSpecifiedCoordInSelectedSFov(1, 1, 100, 100);
		});

		await waitFor(() => {
			expect(result.current.isSpecifiedCoordInSFov).toBeFalsy();
			expect(setCoord).not.toBeCalled();
		});
	});

	test("setIsSpecifiedCoordInSelectedSFov 指定座標が全てsFov範囲内の場合、isSpecifiedCoordInSFovをtrueにする", async () => {
		useIdwSpy.mockReturnValue(useIdwSpyDefault);
		useSEMImageValueSpy.mockReturnValue({ coordX: 100, coordY: 100 });
		const { result } = renderHook(() => useSFov(), {
			wrapper,
		});

		act(() => {
			result.current.setChipX(1);
			result.current.setChipY(1);
			result.current.setSFovX(55);
			result.current.setSFovY(30);
			result.current.setIsSpecifiedCoordInSelectedSFov(1, 1, 50, 50);
		});

		await waitFor(() => {
			expect(result.current.isSpecifiedCoordInSFov).toBeTruthy();
			expect(setCoord).toBeCalledWith(50, 50);
		});
	});

	test("getSpecifiedCoordForCanvas getSFovSizeがundefinedだった場合、{ left: 0, top: 0 }を返す", async () => {
		useIdwSpy.mockReturnValue({
			...useIdwSpyDefault,
			getSFovSize: vi.fn(() => undefined),
		});
		useSEMImageValueSpy.mockReturnValue({ coordX: 100, coordY: 100 });
		const { result } = renderHook(() => useSFov(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.getSpecifiedCoordForCanvas(semSize)).toStrictEqual({
				left: 0,
				top: 0,
			});
		});
	});

	test("getSpecifiedCoordForCanvas getSFovSizeがundefined以外だった場合は座標計算結果を返す", async () => {
		useIdwSpy.mockReturnValue(useIdwSpyDefault);
		const coordX = 100;
		const coordY = 100;
		useSEMImageValueSpy.mockReturnValue({ coordX, coordY });
		const { result } = renderHook(() => useSFov(), {
			wrapper,
		});
		act(() => {
			result.current.setChipX(testChipX);
			result.current.setChipY(testChipY);
			result.current.setSFovX(testSFovX);
			result.current.setSFovY(testSFovY);
		});
		const expectLeft = testSFovX - (coordX - fovSizeX / 2);
		const expectTop = fovSizeY - testSFovY - (fovSizeY - coordX - fovSizeX / 2);

		await waitFor(() => {
			expect(result.current.getSpecifiedCoordForCanvas(semSize)).toStrictEqual({
				left: expectLeft,
				top: expectTop,
			});
		});
	});

	test("getSpecifiedCoordForCanvas Coord未設定だった場合、{ left: 0, top: 0 }を返す", async () => {
		useIdwSpy.mockReturnValue(useIdwSpyDefault);
		useSEMImageValueSpy.mockReturnValue({
			coordX: undefined,
			coordY: undefined,
		});
		const { result } = renderHook(() => useSFov(), {
			wrapper,
		});

		await waitFor(() => {
			expect(result.current.getSpecifiedCoordForCanvas(semSize)).toStrictEqual({
				left: 0,
				top: 0,
			});
		});
	});
});
