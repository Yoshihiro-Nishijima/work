import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import * as getSFovs from "~/features/map/api/getSFovs";
import { useSFovs } from "~/features/map/hooks/useSFovs";
import * as useResultName from "~/features/misc/hooks/useResultName";
import sfovs from "~/mocks/sfovs.json";

const useResultNameSpy = vi.spyOn(useResultName, "useResultName");
const resultName = "result";
const useResultNameSpyDefault = {
	resultName,
	toolData: "toolData",
	setResultName: vi.fn(),
};

const getSFovsSpy = vi.spyOn(getSFovs, "getSFovs");
const controller = new AbortController();

describe("useSFovs", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("sFovList resultNameが空の場合", async () => {
		useResultNameSpy.mockReturnValue({
			...useResultNameSpyDefault,
			resultName: "",
		});

		const { result } = renderHook(() => useSFovs(), {
			wrapper,
		});

		await waitFor(() => {
			expect(getSFovsSpy).not.toBeCalled();
			expect(result.current.sFovList).toBeUndefined();
		});
	});

	test("sFovList getSFovsがエラーの場合", async () => {
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		getSFovsSpy.mockRejectedValue(new Error("fail"));

		const { result } = renderHook(() => useSFovs(), {
			wrapper,
		});

		await waitFor(() => {
			expect(getSFovsSpy).toBeCalledWith(resultName, controller.signal);
			expect(result.current.sFovList).toBeUndefined();
		});
	});

	test("sFovList getSFovsが正常の場合、getSFovsの結果を格納する", async () => {
		useResultNameSpy.mockReturnValue(useResultNameSpyDefault);
		getSFovsSpy.mockResolvedValue(sfovs);

		const { result } = renderHook(() => useSFovs(), {
			wrapper,
		});

		await waitFor(() => {
			expect(getSFovsSpy).toBeCalledWith(resultName, controller.signal);
			expect(result.current.sFovList).toEqual(sfovs);
		});
	});
});
