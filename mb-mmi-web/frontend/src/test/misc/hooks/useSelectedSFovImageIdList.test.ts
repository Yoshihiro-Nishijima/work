import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { useAtomValue } from "jotai";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import { resultNameAtom } from "~/features/misc/hooks/useResultName";
import {
	selectedSFovImageIdSetReadAtom,
	selectedSFovListReadAtom,
	useSelectedSFovImageIdList,
} from "~/features/misc/hooks/useSelectedSFovImageIdList";
import * as getFov from "~/features/s-fov-list/api/getFov";
import * as useFovList from "~/features/s-fov-list/hooks/useFovList";
import type { Fov } from "~/features/s-fov-list/types";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

// 取得済みFovリスト
const fovListAtomSpy = vi.spyOn(useFovList.fovListAtom, "read");
const fetchedFovList: Fov[] = [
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
		sfovno: 2,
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
	{
		imageid: 4,
		defectNum: 5,
		seqno: 1,
		areano: 1,
		mfovno: 1,
		sfovno: 4,
		indexX: 4,
		indexY: 0,
		coordX: 3140216,
		coordY: 7698038,
	},
];
fovListAtomSpy.mockReturnValue(fetchedFovList);

// 未取得Fovリスト(imageId指定の追加fetch用)
const getFovSpy = vi.spyOn(getFov, "getFov");
const unFetchedFovList: Fov[] = [
	{
		imageid: 5,
		defectNum: 5,
		seqno: 1,
		areano: 1,
		mfovno: 1,
		sfovno: 5,
		indexX: 4,
		indexY: 0,
		coordX: 3140216,
		coordY: 7698038,
	},
];

const resultNameAtomSpy = vi.spyOn(resultNameAtom, "read");
const resultName = "result-name";
resultNameAtomSpy.mockReturnValue(resultName);

const renderUseSelectedSFovImageIdList = () =>
	renderHook(
		() => {
			return {
				...useSelectedSFovImageIdList(),
				selectedSFovList: useAtomValue(selectedSFovListReadAtom),
				selectedSFovImageIdSet: useAtomValue(selectedSFovImageIdSetReadAtom),
			};
		},
		{ wrapper },
	);

describe("useSelectedSFovImageIdList", () => {
	afterEach(() => {
		vi.clearAllMocks();
		cleanup();

		getFovSpy.mockReset();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("selectedSFovListAtomの初期値確認", () => {
		const { result } = renderUseSelectedSFovImageIdList();
		expect(result.current.selectedSFovList).toStrictEqual([]);
	});

	test("selectedSFovImageIdSetの初期値確認", () => {
		const { result } = renderUseSelectedSFovImageIdList();
		expect(result.current.selectedSFovImageIdSet).toStrictEqual(new Set());
	});

	test("add確認", () => {
		const addFovs = [fetchedFovList[1], fetchedFovList[3]];
		const addImageIds = addFovs.map((fov) => fov.imageid);
		const { result } = renderUseSelectedSFovImageIdList();

		act(() => {
			result.current.add(addFovs);
		});
		expect(result.current.selectedSFovList).toStrictEqual(addFovs);
		expect(result.current.selectedSFovImageIdSet).toStrictEqual(
			new Set<number>(addImageIds),
		);
		// 追加済みFovのadd
		act(() => {
			result.current.add([addFovs[0]]);
		});
		expect(result.current.selectedSFovList).toStrictEqual(addFovs);
		expect(result.current.selectedSFovImageIdSet).toStrictEqual(
			new Set<number>(addImageIds),
		);
	});

	test("addById 引数:addImageIdListのsizeが0の場合、何もしない", async () => {
		const { result } = renderUseSelectedSFovImageIdList();

		act(() => {
			result.current.addById([]);
		});

		expect(getFovSpy).not.toBeCalled();
		await waitFor(() => {
			expect(result.current.selectedSFovList).toStrictEqual([]);
			expect(result.current.selectedSFovImageIdSet).toStrictEqual(new Set());
		});
	});

	test("addById getFovがエラーの場合、値を更新しない", async () => {
		const addFovs = [fetchedFovList[0], fetchedFovList[1], unFetchedFovList[0]];
		const addImageIds = addFovs.map((fov) => fov.imageid);
		getFovSpy.mockRejectedValue(new Error("fail"));
		const query = `filter=${encodeURIComponent(
			JSON.stringify({
				items: [
					{
						field: "imageid",
						operator: "isAnyOf",
						value: [unFetchedFovList[0].imageid],
					},
				],
			}),
		)}`;
		const { result } = renderUseSelectedSFovImageIdList();

		act(() => {
			result.current.addById(addImageIds);
		});

		expect(getFovSpy).toBeCalledWith(
			resultName,
			query,
			new AbortController().signal,
		);
		await waitFor(() => {
			expect(result.current.selectedSFovList).toStrictEqual([]);
			expect(result.current.selectedSFovImageIdSet).toStrictEqual(new Set());
		});
	});

	test("addById getFovが成功かつ取得結果が0件の場合、値を更新しない", async () => {
		const addFovs = [fetchedFovList[0], fetchedFovList[1], unFetchedFovList[0]];
		const addImageIds = addFovs.map((fov) => fov.imageid);
		getFovSpy.mockReturnValue(
			Promise.resolve({ total: 0, fovs: unFetchedFovList }),
		);
		const query = `filter=${encodeURIComponent(
			JSON.stringify({
				items: [
					{
						field: "imageid",
						operator: "isAnyOf",
						value: [unFetchedFovList[0].imageid],
					},
				],
			}),
		)}`;
		const { result } = renderUseSelectedSFovImageIdList();

		act(() => {
			result.current.addById(addImageIds);
		});

		expect(getFovSpy).toBeCalledWith(
			resultName,
			query,
			new AbortController().signal,
		);
		await waitFor(() => {
			expect(result.current.selectedSFovList).toStrictEqual([]);
			expect(result.current.selectedSFovImageIdSet).toStrictEqual(new Set());
		});
	});

	test("addById getFovが成功かつ取得結果が1件以上の場合、取得結果を選択中sFOVリストにセットする", async () => {
		const addFovs = [fetchedFovList[0], fetchedFovList[1], unFetchedFovList[0]];
		const addImageIds = addFovs.map((fov) => fov.imageid);
		getFovSpy.mockReturnValue(
			Promise.resolve({ total: 1, fovs: unFetchedFovList }),
		);
		const query = `filter=${encodeURIComponent(
			JSON.stringify({
				items: [
					{
						field: "imageid",
						operator: "isAnyOf",
						value: [unFetchedFovList[0].imageid],
					},
				],
			}),
		)}`;
		const { result } = renderUseSelectedSFovImageIdList();

		act(() => {
			result.current.addById(addImageIds);
		});

		expect(getFovSpy).toBeCalledWith(
			resultName,
			query,
			new AbortController().signal,
		);
		await waitFor(() => {
			expect(result.current.selectedSFovList).toStrictEqual(addFovs);
			expect(result.current.selectedSFovImageIdSet).toStrictEqual(
				new Set<number>(addImageIds),
			);
		});
	});

	test("addAll確認", () => {
		const addImageIdSet = new Set(fetchedFovList.map((fov) => fov.imageid));
		const { result } = renderUseSelectedSFovImageIdList();

		act(() => {
			result.current.addAll();
		});
		expect(result.current.selectedSFovList).toStrictEqual(fetchedFovList);
		expect(result.current.selectedSFovImageIdSet).toStrictEqual(addImageIdSet);
	});

	test("remove確認", async () => {
		const removeImageIdList = [1, 2];
		const expectFovs = fetchedFovList.filter(
			(fov) => !removeImageIdList.includes(fov.imageid),
		);
		const expectImageIdSet = new Set(expectFovs.map((fov) => fov.imageid));
		const { result } = renderUseSelectedSFovImageIdList();

		act(() => {
			result.current.addAll();
			result.current.remove(removeImageIdList);
		});
		await waitFor(() => {
			expect(result.current.selectedSFovList).toStrictEqual(expectFovs);
			expect(result.current.selectedSFovImageIdSet).toStrictEqual(
				expectImageIdSet,
			);
		});
	});

	test("removeAll確認", () => {
		const expectImageIdSet = new Set(
			unFetchedFovList.map((fov) => fov.imageid),
		);
		const { result } = renderUseSelectedSFovImageIdList();

		act(() => {
			// fovListに含まれないものも追加
			result.current.add([...fetchedFovList, ...unFetchedFovList]);
			// fovList全削除
			result.current.removeAll();
		});
		expect(result.current.selectedSFovList).toStrictEqual(unFetchedFovList);
		expect(result.current.selectedSFovImageIdSet).toStrictEqual(
			expectImageIdSet,
		);
	});

	test("toggle確認", async () => {
		const { result } = renderUseSelectedSFovImageIdList();

		// 未選択 → 選択
		act(() => {
			result.current.toggle(fetchedFovList[0].imageid);
		});
		await waitFor(() => {
			expect(result.current.selectedSFovList).toStrictEqual([
				fetchedFovList[0],
			]);
			expect(result.current.selectedSFovImageIdSet).toStrictEqual(
				new Set<number>([fetchedFovList[0].imageid]),
			);
		});
		// 選択 → 未選択
		act(() => {
			result.current.toggle(fetchedFovList[0].imageid);
		});
		await waitFor(() => {
			expect(result.current.selectedSFovList).toStrictEqual([]);
			expect(result.current.selectedSFovImageIdSet).toStrictEqual(
				new Set<number>(),
			);
		});
	});
});
