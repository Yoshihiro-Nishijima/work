import { act, cleanup, renderHook } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import { useMapSelectedSFov } from "~/features/misc/hooks/useMapSelectedSfov";
import * as useSelectedDefect from "~/features/misc/hooks/useSelectedDefect";
import * as useSetSFovList from "~/features/s-fov-list/hooks/useFovList";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

const useSelectedDefectSpy = vi.spyOn(useSelectedDefect, "useSelectedDefect");
const setSelectedDefect = vi.fn();
const useSelectedDefectSpyDefault = {
	selectedDefect: undefined,
	setSelectedDefect,
};
useSelectedDefectSpy.mockReturnValue(useSelectedDefectSpyDefault);

const useSetSFovListSpy = vi.spyOn(useSetSFovList, "useSetSFovList");
const setSelectedFovImageId = vi.fn();
const useSetSFovListSpyDefault = {
	setPagination: vi.fn(),
	sort: [],
	setSort: vi.fn(),
	columnVisibilityModel: undefined,
	setColumnVisibilityModel: vi.fn(),
	setSelectedFovImageId,
	setSelectedFovImageIdForTraining: vi.fn(),
	setFetchedFovList: vi.fn(),
	setFovList: vi.fn(),
};
useSetSFovListSpy.mockReturnValue(useSetSFovListSpyDefault);

const testImageId = 5;

describe("useMapSelectedSFov", () => {
	afterEach(() => {
		cleanup();
		vi.resetAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("updateSelectedSFov imageid設定", async () => {
		const { result } = renderHook(() => useMapSelectedSFov(), {
			wrapper,
		});

		act(() => {
			result.current.updateSelectedSFov(testImageId);
		});

		expect(setSelectedFovImageId).toBeCalledWith(testImageId);
		expect(setSelectedDefect).toBeCalledWith(undefined);
	});
});
