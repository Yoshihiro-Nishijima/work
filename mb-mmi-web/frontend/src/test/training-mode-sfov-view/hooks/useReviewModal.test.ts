import type { GridSortModel } from "@mui/x-data-grid-pro";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import {
	afterAll,
	afterEach,
	beforeEach,
	describe,
	expect,
	test,
	vi,
} from "vitest";
import * as useSFovViewModal from "~/features/integrated-viewer-sfov-view/hooks/useSFovViewModal";
import * as useMfovnoForSEMImage from "~/features/map/hooks/useMfovnoForSEMImage";
import * as useSfovnoForSEMImage from "~/features/map/hooks/useSfovnoForSEMImage";
import * as useSelectedSFovImageIdList from "~/features/misc/hooks/useSelectedSFovImageIdList";
import type { Fov } from "~/features/s-fov-list/types";
import {
	useReviewModal,
	useReviewSFov,
} from "~/features/training-mode-sfov-view/hooks/useReviewModal";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

// useTrainingModeSFovViewModal.ts より流用
const MAX_UNDO_COUNT = 10;

const useMfovnoForSEMImageSpy = vi.spyOn(
	useMfovnoForSEMImage,
	"useMfovnoForSEMImage",
);
const setMfovnoForSEMImageFn = vi.fn();
useMfovnoForSEMImageSpy.mockReturnValue({
	mfovnoForSEMImage: undefined,
	setMfovnoForSEMImage: setMfovnoForSEMImageFn,
});

const useSfovnoForSEMImageSpy = vi.spyOn(
	useSfovnoForSEMImage,
	"useSfovnoForSEMImage",
);
const setSfovnoForSEMImageFn = vi.fn();
const useSfovnoForSEMImageSpyDefault = {
	sfovnoForSEMImage: undefined,
	setSfovnoForSEMImage: setSfovnoForSEMImageFn,
	initSFovViewSEMImageInfo: vi.fn(),
};
useSfovnoForSEMImageSpy.mockReturnValue(useSfovnoForSEMImageSpyDefault);

const testSelectedFovList: Fov[] = [
	{
		imageid: 1,
		mfovno: 11,
		sfovno: 21,
		areano: 3,
		seqno: 4,
		indexX: 5,
		indexY: 6,
		coordX: 71,
		coordY: 8,
		defectNum: 9,
	},
	{
		imageid: 3,
		mfovno: 13,
		sfovno: 23,
		areano: 3,
		seqno: 4,
		indexX: 5,
		indexY: 6,
		coordX: 37,
		coordY: 8,
		defectNum: 9,
	},
	{
		imageid: 2,
		mfovno: 12,
		sfovno: 22,
		areano: 3,
		seqno: 4,
		indexX: 5,
		indexY: 6,
		coordX: 72,
		coordY: 8,
		defectNum: undefined,
	},
];

// Reviewモードの初期表示で imageId昇順にソートされる
const testReviewFovList: Fov[] = [
	testSelectedFovList[0],
	testSelectedFovList[2],
	testSelectedFovList[1],
];

function generateTestDataList(count: number): Fov[] {
	const datalist: Fov[] = [];
	for (let i = 1; i < count + 1; i++) {
		datalist.push({
			imageid: i,
			mfovno: i,
			sfovno: i,
			areano: 3,
			seqno: 4,
			indexX: 5,
			indexY: 6,
			coordX: 7,
			coordY: 8,
			defectNum: 9,
		});
	}
	return datalist;
}
const useSFovViewModalSpy = vi.spyOn(useSFovViewModal, "useSFovViewModal");
const updateSFovViewModalOpenFn = vi.fn();
const defaultUseSFovViewModalParam = {
	isSFovViewModalOpen: false,
	updateSFovViewModalOpen: updateSFovViewModalOpenFn,
};
useSFovViewModalSpy.mockReturnValue(defaultUseSFovViewModalParam);

const selectedSFovListReadAtomSpy = vi.spyOn(
	useSelectedSFovImageIdList.selectedSFovListReadAtom,
	"read",
);

const selectedSFovImageIdSetReadAtomSpy = vi.spyOn(
	useSelectedSFovImageIdList.selectedSFovImageIdSetReadAtom,
	"read",
);
const useSelectedSFovImageIdListSpy = vi.spyOn(
	useSelectedSFovImageIdList,
	"useSelectedSFovImageIdList",
);
const addFn = vi.fn();
const removeFn = vi.fn();
const defaultSelectedSFovImageIdListParam = {
	add: addFn,
	addById: vi.fn(),
	addAll: vi.fn(),
	remove: removeFn,
	removeAll: vi.fn(),
	toggle: vi.fn(),
};
useSelectedSFovImageIdListSpy.mockReturnValue(
	defaultSelectedSFovImageIdListParam,
);

describe("useReviewModal", () => {
	afterAll(() => {
		vi.restoreAllMocks();
	});

	describe("sortFovList 確認", () => {
		beforeEach(() => {
			selectedSFovListReadAtomSpy.mockReturnValue(testSelectedFovList);
		});
		afterEach(() => {
			cleanup();
			vi.clearAllMocks();
		});
		afterAll(() => {
			selectedSFovListReadAtomSpy.mockReset();
		});

		test("初期ソート(imageId-asc)", () => {
			const { result } = renderHook(() => useReviewSFov(), { wrapper });
			expect(result.current.reviewFovList).toStrictEqual(testReviewFovList);
		});

		test("ソート(sfovno-desc)", () => {
			const sortModel: GridSortModel = [{ field: "sfovno", sort: "desc" }];
			const { result } = renderHook(() => useReviewSFov(), { wrapper });

			act(() => {
				result.current.setSortModel(sortModel);
			});
			expect(result.current.reviewFovList.map((f) => f.imageid)).toEqual([
				3, 2, 1,
			]);
		});

		test("ソート(defectNum-asc include undefined)", () => {
			const sortModel: GridSortModel = [{ field: "defectNum", sort: "asc" }];
			const { result } = renderHook(() => useReviewSFov(), { wrapper });

			act(() => {
				result.current.setSortModel(sortModel);
			});
			expect(result.current.reviewFovList.map((f) => f.imageid)).toEqual([
				1, 3, 2,
			]);
		});

		test("ソート(areaNo-asc and coordX desc)", () => {
			const sortModel: GridSortModel = [
				{ field: "areaNo", sort: "asc" },
				{ field: "coordX", sort: "desc" },
			];
			const { result } = renderHook(() => useReviewSFov(), { wrapper });

			act(() => {
				result.current.setSortModel(sortModel);
			});
			expect(result.current.reviewFovList.map((f) => f.imageid)).toEqual([
				2, 1, 3,
			]);
		});
	});

	describe("useReviewModal 確認", () => {
		afterEach(() => {
			cleanup();
			vi.clearAllMocks();
			selectedSFovImageIdSetReadAtomSpy.mockReset();
		});
		afterAll(() => {
			selectedSFovListReadAtomSpy.mockReset();
		});

		test("useReviewModal プロパティの初期値確認", () => {
			selectedSFovImageIdSetReadAtomSpy.mockReturnValue(new Set([]));

			const { result } = renderHook(() => useReviewModal(), { wrapper });

			expect(result.current.isReviewModalOpen).toBeFalsy();
			expect(result.current.isReviewModalDisabled).toBeTruthy();
		});

		test("isReviewModalDisabled 選択中sFovがある場合、falseをセットする", async () => {
			selectedSFovImageIdSetReadAtomSpy.mockReturnValue(new Set([1]));

			const { result } = renderHook(() => useReviewModal(), { wrapper });

			await waitFor(() => {
				expect(result.current.isReviewModalDisabled).toBeFalsy();
			});
		});

		test("isReviewModalDisabled 選択中sFovがない場合、trueをセットする", async () => {
			selectedSFovImageIdSetReadAtomSpy.mockReturnValue(new Set([]));

			const { result } = renderHook(() => useReviewModal(), { wrapper });

			await waitFor(() => {
				expect(result.current.isReviewModalDisabled).toBeTruthy();
			});
		});

		test("setReviewModalOpen 引数isOpenがtrueの場合、リスト行選択状態、SEMImage表示をクリアしない", async () => {
			selectedSFovImageIdSetReadAtomSpy.mockReturnValue(new Set([]));

			const { result } = renderHook(() => useReviewModal(), { wrapper });

			act(() => {
				result.current.setReviewModalOpen(true);
			});

			await waitFor(() => {
				expect(setMfovnoForSEMImageFn).not.toBeCalled();
				expect(setSfovnoForSEMImageFn).not.toBeCalled();
				expect(updateSFovViewModalOpenFn).toBeCalledWith(true);
				expect(result.current.isReviewModalOpen).toBeTruthy();
			});
		});

		test("setReviewModalOpen 引数isOpenがfalseの場合、リスト行選択状態、SEMImage表示をクリアする", async () => {
			selectedSFovImageIdSetReadAtomSpy.mockReturnValue(new Set([]));

			const { result } = renderHook(() => useReviewModal(), { wrapper });

			act(() => {
				result.current.setReviewModalOpen(false);
			});

			await waitFor(() => {
				expect(setMfovnoForSEMImageFn).toBeCalledWith(undefined);
				expect(setSfovnoForSEMImageFn).toBeCalledWith(undefined);
				expect(updateSFovViewModalOpenFn).toBeCalledWith(false);
				expect(result.current.isReviewModalOpen).toBeFalsy();
			});
		});
	});

	describe("useReviewSFov 確認", () => {
		afterEach(() => {
			cleanup();
			vi.clearAllMocks();

			selectedSFovListReadAtomSpy.mockReset();
			selectedSFovImageIdSetReadAtomSpy.mockReset();
		});

		test("useReviewSFov プロパティの初期値確認", () => {
			selectedSFovListReadAtomSpy.mockReturnValue([]);
			const { result } = renderHook(() => useReviewSFov(), { wrapper });

			expect(result.current.reviewFovList).toStrictEqual([]);
			expect(result.current.rowSelectionModel).toEqual([]);
			expect(result.current.isUndoDisabled).toBeTruthy();
			expect(result.current.isRemoveDisabled).toBeTruthy();
			expect(result.current.isPrevDisabled).toBeTruthy();
			expect(result.current.isNextDisabled).toBeTruthy();
		});

		test("setReviewFovList TrainingModeで選択中のsFovリストをセットする", async () => {
			selectedSFovListReadAtomSpy.mockReturnValue(testSelectedFovList);

			const { result } = renderHook(() => useReviewSFov(), { wrapper });

			await waitFor(() => {
				expect(result.current.reviewFovList).toStrictEqual(testReviewFovList);
			});
		});

		test("setShowingSFov 引数:fovが設定有りの場合、setMfovnoForSEMImage、setSfovnoForSEMImageにfov.mfovno,fov.sfovnoをセットする", async () => {
			selectedSFovListReadAtomSpy.mockReturnValue(testSelectedFovList);

			const { result } = renderHook(() => useReviewSFov(), { wrapper });
			// 先頭行を選択
			act(() => {
				result.current.setShowingSFov(testReviewFovList[0]);
			});
			await waitFor(() => {
				expect(result.current.rowSelectionModel).toEqual([
					testReviewFovList[0].imageid,
				]);
				expect(setMfovnoForSEMImageFn).toBeCalledWith(
					testReviewFovList[0].mfovno,
				);
				expect(setSfovnoForSEMImageFn).toBeCalledWith(
					testReviewFovList[0].sfovno,
				);
				expect(result.current.isRemoveDisabled).toBeFalsy();
				expect(result.current.isPrevDisabled).toBeTruthy();
				expect(result.current.isNextDisabled).toBeFalsy();
			});
			// 中間行を選択
			act(() => {
				result.current.setShowingSFov(testReviewFovList[1]);
			});
			await waitFor(() => {
				expect(result.current.isPrevDisabled).toBeFalsy();
				expect(result.current.isNextDisabled).toBeFalsy();
			});
			// 末尾行を選択
			act(() => {
				result.current.setShowingSFov(testReviewFovList[2]);
			});
			await waitFor(() => {
				expect(result.current.isPrevDisabled).toBeFalsy();
				expect(result.current.isNextDisabled).toBeTruthy();
			});
		});

		test("setShowingSFov 引数:fovがundefinedの場合、setMfovnoForSEMImage、setMfovnoForSEMImageにundefinedをセットする", async () => {
			selectedSFovListReadAtomSpy.mockReturnValue([]);

			const { result } = renderHook(() => useReviewSFov(), { wrapper });

			act(() => {
				result.current.setShowingSFov(undefined);
			});

			await waitFor(() => {
				expect(result.current.rowSelectionModel).toEqual([]);
				expect(setMfovnoForSEMImageFn).toBeCalledWith(undefined);
				expect(setSfovnoForSEMImageFn).toBeCalledWith(undefined);
				expect(result.current.isRemoveDisabled).toBeTruthy();
				expect(result.current.isPrevDisabled).toBeTruthy();
				expect(result.current.isNextDisabled).toBeTruthy();
			});
		});

		test("removeFromSelection selectedReviewFovがnullの場合、何もしない", async () => {
			selectedSFovListReadAtomSpy.mockReturnValue([]);

			const { result } = renderHook(() => useReviewSFov(), { wrapper });

			act(() => {
				result.current.setShowingSFov(undefined);
				result.current.removeFromSelection();
			});

			await waitFor(() => {
				expect(removeFn).not.toBeCalled();
			});
		});

		test("removeFromSelection reviewFovList.lengthが1以下の場合、何もしない", async () => {
			selectedSFovListReadAtomSpy.mockReturnValue([testSelectedFovList[0]]);

			const { result } = renderHook(() => useReviewSFov(), { wrapper });

			act(() => {
				result.current.removeFromSelection();
			});

			await waitFor(() => {
				expect(removeFn).not.toBeCalled();
				expect(result.current.isRemoveDisabled).toBeTruthy();
			});
		});

		test("removeFromSelection reviewFovListの先頭行を削除する", async () => {
			selectedSFovListReadAtomSpy.mockReturnValue(testSelectedFovList);
			selectedSFovImageIdSetReadAtomSpy.mockReturnValue(new Set([1, 2, 3]));

			const { result } = renderHook(() => useReviewSFov(), { wrapper });

			act(() => {
				result.current.setShowingSFov(testReviewFovList[0]);
			});

			act(() => {
				result.current.removeFromSelection();
			});

			await waitFor(() => {
				expect(removeFn).toBeCalledWith([testReviewFovList[0].imageid]);
				const expecetdFovList = [testReviewFovList[1], testReviewFovList[2]];
				expect(result.current.reviewFovList).toStrictEqual(expecetdFovList);
				expect(result.current.rowSelectionModel).toEqual([
					testReviewFovList[1].imageid,
				]);
				expect(result.current.isUndoDisabled).toBeFalsy();
			});
		});

		test("removeFromSelection reviewFovListの末尾行を削除する", async () => {
			selectedSFovListReadAtomSpy.mockReturnValue(testSelectedFovList);
			selectedSFovImageIdSetReadAtomSpy.mockReturnValue(new Set([1, 2, 3]));

			const { result } = renderHook(() => useReviewSFov(), { wrapper });

			act(() => {
				result.current.setShowingSFov(testReviewFovList[2]);
			});

			act(() => {
				result.current.removeFromSelection();
			});

			await waitFor(() => {
				expect(removeFn).toBeCalledWith([testReviewFovList[2].imageid]);
				const expecetdFovList = [testReviewFovList[0], testReviewFovList[1]];
				expect(result.current.reviewFovList).toStrictEqual(expecetdFovList);
				expect(result.current.rowSelectionModel).toStrictEqual([
					testReviewFovList[1].imageid,
				]);
				expect(result.current.isUndoDisabled).toBeFalsy();
			});
		});

		test("removeFromSelection reviewFovListを下限まで削除する", async () => {
			selectedSFovListReadAtomSpy.mockReturnValue(testSelectedFovList);
			useSfovnoForSEMImageSpy.mockReturnValue(useSfovnoForSEMImageSpyDefault);
			selectedSFovImageIdSetReadAtomSpy.mockReturnValue(new Set([1, 2, 3]));

			const { result } = renderHook(() => useReviewSFov(), { wrapper });

			act(() => {
				result.current.setShowingSFov(testReviewFovList[0]);
			});

			await waitFor(() => {
				expect(result.current.reviewFovList).toStrictEqual(testReviewFovList);
			});
			// 3->2件
			act(() => {
				result.current.removeFromSelection();
			});
			await waitFor(() => {
				expect(result.current.reviewFovList).toStrictEqual([
					testReviewFovList[1],
					testReviewFovList[2],
				]);
				expect(result.current.rowSelectionModel).toEqual([
					testReviewFovList[1].imageid,
				]);
				expect(result.current.isUndoDisabled).toBeFalsy();
				expect(result.current.isRemoveDisabled).toBeFalsy();
			});
			// 2->1件
			act(() => {
				result.current.removeFromSelection();
			});
			await waitFor(() => {
				expect(result.current.reviewFovList).toStrictEqual([
					testReviewFovList[2],
				]);
				expect(result.current.rowSelectionModel).toEqual([
					testReviewFovList[2].imageid,
				]);
				expect(result.current.isUndoDisabled).toBeFalsy();
				expect(result.current.isRemoveDisabled).toBeTruthy();
			});
			// 1件未満にはできない
			act(() => {
				result.current.removeFromSelection();
			});
			await waitFor(() => {
				expect(result.current.reviewFovList).toStrictEqual([
					testReviewFovList[2],
				]);
				expect(result.current.rowSelectionModel).toEqual([
					testReviewFovList[2].imageid,
				]);
				expect(result.current.isUndoDisabled).toBeFalsy();
				expect(result.current.isRemoveDisabled).toBeTruthy();
			});
		});

		test("undoSelection reviewFovListを11回削除後、undoを上限10回まで実施する", async () => {
			const testFovList = generateTestDataList(MAX_UNDO_COUNT + 2);
			selectedSFovListReadAtomSpy.mockReturnValue(testFovList);
			selectedSFovImageIdSetReadAtomSpy.mockReturnValue(
				new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]),
			);
			const { result } = renderHook(() => useReviewSFov(), { wrapper });

			act(() => {
				result.current.setShowingSFov(testFovList[0]);
			});

			// undo上限+1回削除
			for (let i = 0; i < MAX_UNDO_COUNT + 1; i++) {
				act(() => {
					result.current.removeFromSelection();
				});
			}

			// 上限回数undo
			for (let i = 0; i < MAX_UNDO_COUNT; i++) {
				act(() => {
					result.current.undoSelection();
				});
			}

			await waitFor(() => {
				expect(addFn).toBeCalledWith([testFovList[10]]);
			});

			// 上限回数を上回るundoはできない
			act(() => {
				result.current.undoSelection();
			});

			await waitFor(() => {
				expect(addFn).not.toBeCalledWith([testFovList[11]]);
			});
		});

		test("showPrevSFov reviewFovListが0件の場合、何もしない", async () => {
			selectedSFovListReadAtomSpy.mockReturnValue([]);

			const { result } = renderHook(() => useReviewSFov(), { wrapper });

			act(() => {
				result.current.showPrevSFov();
			});

			await waitFor(() => {
				expect(result.current.reviewFovList).toStrictEqual([]);
				expect(result.current.isRemoveDisabled).toBeTruthy();
				expect(result.current.isPrevDisabled).toBeTruthy();
				expect(result.current.isNextDisabled).toBeTruthy();
			});
		});

		test("showPrevSFov 選択行が3→2→1になった時に、isPrevDisabledにtrueをセットする", async () => {
			selectedSFovListReadAtomSpy.mockReturnValue(testSelectedFovList);

			const { result } = renderHook(() => useReviewSFov(), { wrapper });

			act(() => {
				result.current.setShowingSFov(testReviewFovList[2]);
			});

			// 3行目選択中
			await waitFor(() => {
				expect(result.current.isPrevDisabled).toBeFalsy();
				expect(result.current.isNextDisabled).toBeTruthy();
			});
			// 3->2行目
			act(() => {
				result.current.showPrevSFov();
			});
			await waitFor(() => {
				expect(result.current.rowSelectionModel).toEqual([
					testReviewFovList[1].imageid,
				]);
				expect(result.current.isPrevDisabled).toBeFalsy();
				expect(result.current.isNextDisabled).toBeFalsy();
			});
			// 2->1行目
			act(() => {
				result.current.showPrevSFov();
			});
			await waitFor(() => {
				expect(result.current.rowSelectionModel).toEqual([
					testReviewFovList[0].imageid,
				]);
				expect(result.current.isPrevDisabled).toBeTruthy();
				expect(result.current.isNextDisabled).toBeFalsy();
			});
			// 1行目の前はないので移動しない
			act(() => {
				result.current.showPrevSFov();
			});
			await waitFor(() => {
				expect(result.current.rowSelectionModel).toEqual([
					testReviewFovList[0].imageid,
				]);
				expect(result.current.isPrevDisabled).toBeTruthy();
				expect(result.current.isNextDisabled).toBeFalsy();
			});
		});

		test("showNextSFov reviewFovListが0件の場合、何もしない", async () => {
			selectedSFovListReadAtomSpy.mockReturnValue([]);

			const { result } = renderHook(() => useReviewSFov(), { wrapper });

			act(() => {
				result.current.showNextSFov();
			});

			await waitFor(() => {
				expect(result.current.reviewFovList).toStrictEqual([]);
				expect(result.current.isRemoveDisabled).toBeTruthy();
				expect(result.current.isPrevDisabled).toBeTruthy();
				expect(result.current.isNextDisabled).toBeTruthy();
			});
		});

		test("showNextSFov 選択行が1→2→3になった時に、isNextDisabledにtrueをセットする", async () => {
			selectedSFovListReadAtomSpy.mockReturnValue(testSelectedFovList);

			const { result } = renderHook(() => useReviewSFov(), { wrapper });

			act(() => {
				result.current.setShowingSFov(testReviewFovList[0]);
			});

			// 1行目選択中
			await waitFor(() => {
				expect(result.current.isPrevDisabled).toBeTruthy();
				expect(result.current.isNextDisabled).toBeFalsy();
			});
			// 1->2行目
			act(() => {
				result.current.showNextSFov();
			});

			await waitFor(() => {
				expect(result.current.rowSelectionModel).toEqual([
					testReviewFovList[1].imageid,
				]);
				expect(result.current.isPrevDisabled).toBeFalsy();
				expect(result.current.isNextDisabled).toBeFalsy();
			});
			// 2->3行目
			act(() => {
				result.current.showNextSFov();
			});

			await waitFor(() => {
				expect(result.current.rowSelectionModel).toEqual([
					testReviewFovList[2].imageid,
				]);
				expect(result.current.isPrevDisabled).toBeFalsy();
				expect(result.current.isNextDisabled).toBeTruthy();
			});
			// 3行目の後はないので移動しない
			act(() => {
				result.current.showNextSFov();
			});

			await waitFor(() => {
				expect(result.current.rowSelectionModel).toEqual([
					testReviewFovList[2].imageid,
				]);
				expect(result.current.isPrevDisabled).toBeFalsy();
				expect(result.current.isNextDisabled).toBeTruthy();
			});
		});

		test("clearHistory 1回remove実行 → clearHistoryを実施することでremoveの履歴がクリアされる", async () => {
			const testFovList = generateTestDataList(MAX_UNDO_COUNT + 2);
			selectedSFovListReadAtomSpy.mockReturnValue(testFovList);
			selectedSFovImageIdSetReadAtomSpy.mockReturnValue(
				new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]),
			);

			const { result } = renderHook(() => useReviewSFov(), { wrapper });

			act(() => {
				result.current.setShowingSFov(testFovList[0]);
			});

			// 1回削除
			act(() => {
				result.current.removeFromSelection();
			});
			await waitFor(() => {
				expect(result.current.rowSelectionModel).toEqual([
					testReviewFovList[1].imageid,
				]);
				expect(result.current.isRemoveDisabled).toBeFalsy();
				expect(result.current.isUndoDisabled).toBeFalsy();
			});

			act(() => {
				result.current.clearHistory();
			});
			// clearHistory実施後、removeの履歴がクリアされる為、undoはできない
			await waitFor(() => {
				expect(result.current.isRemoveDisabled).toBeFalsy();
				expect(result.current.isUndoDisabled).toBeTruthy();
			});
		});
	});
});
