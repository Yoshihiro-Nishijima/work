import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import * as getMps from "~/features/map/api/getMps";
import { useMps } from "~/features/map/hooks/useMps";
import type { ResultArea } from "~/features/map/types";
import * as useResultName from "~/features/misc/hooks/useResultName";
import * as useFovList from "~/features/s-fov-list/hooks/useFovList";
import type { Fov } from "~/features/s-fov-list/types";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

const useResultNameSpy = vi.spyOn(useResultName, "useResultName");
const resultName = "result";
const useResultNameSpyDefault = {
	resultName,
	toolData: "toolData",
	setResultName: vi.fn(),
};

const fovList: Fov[] = [
	{
		imageid: 1,
		defectNum: 5,
		seqno: 1,
		areano: 0,
		mfovno: 1,
		sfovno: 1,
		indexX: 4,
		indexY: 0,
		coordX: 3140214,
		coordY: 7698036,
	},
	{
		imageid: 2,
		defectNum: 2,
		seqno: 1,
		areano: 1,
		mfovno: 1,
		sfovno: 1,
		indexX: 2,
		indexY: 0,
		coordX: 3140215,
		coordY: 7698037,
	},
	{
		imageid: 3,
		defectNum: 4,
		seqno: 1,
		areano: 2,
		mfovno: 1,
		sfovno: 3,
		indexX: 4,
		indexY: 0,
		coordX: 3140216,
		coordY: 7698038,
	},
];

const useFovListSpy = vi.spyOn(useFovList, "useFovList");
const useFovListSpyDefault = {
	total: 0,
	fovList,
	pagination: { page: 0, pageSize: 10 },
	selectedFov: fovList[1],
	selectedFovListForTraining: [],
	getFovByFovNo: vi.fn(),
};
useFovListSpy.mockReturnValue(useFovListSpyDefault);

const TestMps: ResultArea[] = [
	{ areaNo: 1, fovWidth: 12.224, fovHeight: 10.6, imageMfovCount: null },
];

const ExpectMps: ResultArea = {
	areaNo: 1,
	fovWidth: 12.224,
	fovHeight: 10.6,
	imageMfovCount: null,
};

const getMpsSpy = vi.spyOn(getMps, "getMps");
const controller = new AbortController();

describe("useMps", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		useResultNameSpy.mockReset();
		getMpsSpy.mockReset();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("mps resultNameが空の場合", async () => {
		useResultNameSpy.mockReturnValue({
			...useResultNameSpyDefault,
			resultName: "",
		});
		useFovListSpy.mockReturnValue(useFovListSpyDefault);

		const { result } = renderHook(() => useMps(), {
			wrapper,
		});

		await waitFor(() => {
			expect(getMpsSpy).not.toBeCalled();
			expect(result.current.mps).toBeUndefined();
		});
	});

	test("mps getMpsがエラーの場合", async () => {
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		getMpsSpy.mockRejectedValue(new Error("fail"));

		const { result } = renderHook(() => useMps(), {
			wrapper,
		});

		await waitFor(() => {
			expect(getMpsSpy).toBeCalledWith(resultName, controller.signal);
			expect(result.current.mps).toBeUndefined();
		});
	});

	test("mps getMpsが正常の場合、getMpsの結果を格納", async () => {
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		getMpsSpy.mockResolvedValue(TestMps);

		const { result } = renderHook(() => useMps(), {
			wrapper,
		});

		await waitFor(() => {
			expect(getMpsSpy).toBeCalledWith(resultName, controller.signal);
			expect(result.current.mps).toEqual(ExpectMps);
		});
	});

	test("mps selectedFovがnull、getMpsの結果にareano:1が含まれていた場合", async () => {
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		useFovListSpy.mockReturnValue({
			...useFovListSpyDefault,
			selectedFov: undefined,
		});
		getMpsSpy.mockResolvedValue(TestMps);

		const { result } = renderHook(() => useMps(), {
			wrapper,
		});

		await waitFor(() => {
			expect(getMpsSpy).toBeCalledWith(resultName, controller.signal);
			expect(result.current.mps).toEqual(ExpectMps);
		});
	});

	test("mps selectedFov.areanoがgetMpsの取得結果に含まれていない場合", async () => {
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		useFovListSpy.mockReturnValue({
			...useFovListSpyDefault,
			selectedFov: fovList[2],
		});
		getMpsSpy.mockResolvedValue(TestMps);

		const { result } = renderHook(() => useMps(), {
			wrapper,
		});

		await waitFor(() => {
			expect(getMpsSpy).toBeCalledWith(resultName, controller.signal);
			expect(result.current.mps).toBeUndefined();
		});
	});
});
