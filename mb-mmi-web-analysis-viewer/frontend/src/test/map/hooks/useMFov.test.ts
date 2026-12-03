import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { Point } from "pixi.js";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import * as getMFov from "~/features/map/api/getMFov";
import { useMFov } from "~/features/map/hooks/useMFov";
import type { GetMFovParam } from "~/features/map/types";
import * as useMapSelectionStatus from "~/features/misc/hooks/useMapSelectionStatus";
import * as useResultName from "~/features/misc/hooks/useResultName";
import mfov from "~/mocks/mfov.json";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

const useResultNameSpy = vi.spyOn(useResultName, "useResultName");
const resultName = "resultName";
const useResultNameSpyDefault = {
	resultName,
	toolData: "",
	setResultName: vi.fn(),
};
const useMapSelectionStatusSpy = vi.spyOn(
	useMapSelectionStatus,
	"useMapSelectionStatus",
);
const mapSelectionStatus = {
	selectedChipIndex: new Point(1, 0),
	setSelectedChipIndex: vi.fn(),
	selectedSfovPixelPoint: undefined,
	selectedDefectPixelPoint: undefined,
	isFirstSelect: false,
	setIsFirstSelect: vi.fn(),
};

const getMFovSpy = vi.spyOn(getMFov, "getMFov");
const controller = new AbortController();
const param: GetMFovParam = {
	resultName,
	chipIndex: mapSelectionStatus.selectedChipIndex,
};

describe("useMFov", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		getMFovSpy.mockReset();
		useResultNameSpy.mockReset();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("mFovList resultNameが空の場合", async () => {
		useResultNameSpy.mockReturnValue({
			...useResultNameSpyDefault,
			resultName: "",
		});

		const { result } = renderHook(() => useMFov(), { wrapper });

		await waitFor(() => {
			expect(getMFovSpy).not.toBeCalled();
			expect(result.current.mFovList).toEqual([]);
		});
	});

	test("mFovList getMFovがエラーの場合", async () => {
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		useMapSelectionStatusSpy.mockReturnValue(mapSelectionStatus);
		getMFovSpy.mockRejectedValue(new Error("fail"));

		const { result } = renderHook(() => useMFov(), { wrapper });

		await waitFor(() => {
			expect(getMFovSpy).toBeCalledWith(param, controller.signal);
			expect(result.current.mFovList).toEqual([]);
		});
	});

	test("mFovList getMFovが正常の場合、getMFovの結果を格納", async () => {
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		useMapSelectionStatusSpy.mockReturnValue(mapSelectionStatus);
		getMFovSpy.mockResolvedValue(mfov);

		const { result } = renderHook(() => useMFov(), { wrapper });

		await waitFor(() => {
			expect(getMFovSpy).toBeCalledWith(param, controller.signal);
			expect(result.current.mFovList).toEqual(mfov);
		});
	});

	test("findMFov 存在するmfovNoを指定した場合 存在しないmfovNoを指定した場合", async () => {
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		useMapSelectionStatusSpy.mockReturnValue(mapSelectionStatus);
		getMFovSpy.mockResolvedValue(mfov);

		const { result } = renderHook(() => useMFov(), { wrapper });

		await waitFor(() => {
			expect(getMFovSpy).toBeCalledWith(param, controller.signal);
			expect(result.current.mFovList).toStrictEqual(mfov);
		});

		await waitFor(() => {
			// 存在するmfovNoを指定した場合、mfovNoに紐づくMFovが返却されること
			expect(result.current.findMFov(mfov[0].mfovNo)).toEqual(mfov[0]);
			expect(result.current.findMFov(mfov[1].mfovNo)).toEqual(mfov[1]);
			// 存在しないmfovNoを指定した場合、undefinedが返却されること
			expect(result.current.findMFov(99)).toBeUndefined();
		});
	});

	test("findMFov 引数:mfovNoがundefindの場合", async () => {
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		useMapSelectionStatusSpy.mockReturnValue(mapSelectionStatus);
		getMFovSpy.mockResolvedValue(mfov);

		const { result } = renderHook(() => useMFov(), { wrapper });

		await waitFor(() => {
			expect(getMFovSpy).toBeCalledWith(param, controller.signal);
			expect(result.current.mFovList).toStrictEqual(mfov);
		});

		await waitFor(() => {
			// 引数にundefinedを指定した場合、undefinedが返却されること
			expect(result.current.findMFov(undefined)).toBeUndefined();
		});
	});
});
