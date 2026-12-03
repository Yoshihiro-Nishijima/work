import { act, cleanup, renderHook } from "@testing-library/react";
import { useAtomValue } from "jotai";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import type { Pagination, Sort } from "~/features/job-manager-info/types";
import { selectedSFovImageIdSetReadAtom } from "~/features/misc/hooks/useSelectedSFovImageIdList";
import * as useFovList from "~/features/s-fov-list/hooks/useFovList";
import * as useSetSFovList from "~/features/s-fov-list/hooks/useFovList";
import {
	getPickedFovImageIdListAtom,
	usePickedFov,
} from "~/features/s-fov-list/hooks/usePickedFov";
import type { Fov } from "~/features/s-fov-list/types";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

const total: number = 3;
const fovList: Fov[] = [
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
		areano: 1,
		mfovno: 1,
		sfovno: 3,
		indexX: 4,
		indexY: 0,
		coordX: 3140216,
		coordY: 7698038,
	},
];

const pagination: Pagination = { page: 0, pageSize: 10 };

const selectedFovListForTraining: Fov[] = [];
const sort: Sort[] = [];

const selectedSFovImageIdSetReadAtomSpy = vi.spyOn(
	selectedSFovImageIdSetReadAtom,
	"read",
);
const pickedFovImageId = 2;
selectedSFovImageIdSetReadAtomSpy.mockReturnValue(new Set([pickedFovImageId]));

const useFovListSpy = vi.spyOn(useFovList, "useFovList");
const useFovListSpyDefault = {
	total,
	fovList,
	pagination,
	selectedFov: fovList[1],
	selectedFovListForTraining,
	getFovByFovNo: vi.fn(),
};
useFovListSpy.mockReturnValue(useFovListSpyDefault);

const useSetSFovListSpy = vi.spyOn(useSetSFovList, "useSetSFovList");
const setFovList = vi.fn();
const useSetSFovListSpyDefault = {
	setPagination: vi.fn(),
	sort,
	setSort: vi.fn(),
	columnVisibilityModel: undefined,
	setColumnVisibilityModel: vi.fn(),
	setSelectedFovImageId: vi.fn(),
	setSelectedFovImageIdForTraining: vi.fn(),
	setFetchedFovList: vi.fn(),
	setFovList,
};
useSetSFovListSpy.mockReturnValue(useSetSFovListSpyDefault);

const selectedSFovImageId = 1;

const renderPickedFov = () =>
	renderHook(
		() => {
			return {
				...usePickedFov(),
				pickedFovImageIdList: useAtomValue(getPickedFovImageIdListAtom),
			};
		},
		{ wrapper },
	);
describe("useFovPicked", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("setPickedFovState 引数 が true → false", async () => {
		const { result } = renderPickedFov();
		act(() => {
			result.current.setPickedFovState(true);
		});
		expect(setFovList).toBeCalledWith([fovList[selectedSFovImageId]]);
		expect(result.current.pickedFovImageIdList).toStrictEqual([
			pickedFovImageId,
		]);

		act(() => {
			result.current.setPickedFovState(false);
		});
		expect(setFovList).toBeCalledWith(fovList);
		expect(result.current.pickedFovImageIdList).toStrictEqual([]);
	});
});
