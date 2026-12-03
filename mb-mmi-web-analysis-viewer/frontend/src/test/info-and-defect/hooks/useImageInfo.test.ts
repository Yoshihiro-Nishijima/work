import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import * as getImageInfo from "~/features/info-and-defect/api/getImageInfo";
import { useImageInfo } from "~/features/info-and-defect/hooks/useImageInfo";
import * as useResultName from "~/features/misc/hooks/useResultName";

const testData = {
	total: 2,
	imageInfo: [
		{ item: "Width", value: 12.24 },
		{ item: "height", value: 10.8 },
	],
};

const useResultNameSpy = vi.spyOn(useResultName, "useResultName");
const resultName = "resultName";
const useResultNameSpyDefault = {
	resultName,
	toolData: "toolData",
	setResultName: vi.fn(),
};

const getImageInfoSpy = vi.spyOn(getImageInfo, "getImageInfo");
const controller = new AbortController();

describe("useImageInfo", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("total, imageInfoList resultNameが空の場合", async () => {
		useResultNameSpy.mockReturnValue({
			...useResultNameSpyDefault,
			resultName: "",
		});

		const { result } = renderHook(() => useImageInfo(), {});

		await waitFor(() => {
			expect(getImageInfoSpy).not.toBeCalled();
			expect(result.current.total).toEqual(0);
			expect(result.current.imageInfoList).toEqual([]);
		});
	});

	test("total, imageInfoList getImageInfoがエラーの場合", async () => {
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		getImageInfoSpy.mockRejectedValue(new Error("fail"));

		const { result } = renderHook(() => useImageInfo(), {});

		await waitFor(() => {
			expect(getImageInfoSpy).toBeCalledWith(resultName, controller.signal);
			expect(result.current.total).toEqual(0);
			expect(result.current.imageInfoList).toEqual([]);
		});
	});

	test("total, imageInfoList getImageInfoが成功の場合、結果を格納する ", async () => {
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		getImageInfoSpy.mockResolvedValue(testData);

		const { result } = renderHook(() => useImageInfo(), {});

		await waitFor(() => {
			expect(getImageInfoSpy).toBeCalledWith(resultName, controller.signal);
			expect(result.current.total).toEqual(testData.total);
			expect(result.current.imageInfoList).toEqual(testData.imageInfo);
		});
	});
});
