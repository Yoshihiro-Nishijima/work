import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { RESET } from "jotai/utils";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import * as getDefect from "~/features/defect-list/api/getDefect";
import * as useGetDefect from "~/features/defect-list/hooks/useDefect";
import type { DefectRecord } from "~/features/defect-list/types";
import { resultNameAtom } from "~/features/misc/hooks/useResultName";
import {
	useSelectedDefect,
	useSetSelectedDefect,
} from "~/features/misc/hooks/useSelectedDefect";
import { selectedFovAtom } from "~/features/s-fov-list/hooks/useFovList";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

const dummyDefect: DefectRecord = {
	defectId: 1,
	topLeftX: 2470,
	topLeftY: 4156,
	bottomRightX: 2490,
	bottomRightY: 4239,
	abnormality: 8.482,
	defectClass: 0,
	gray: 211,
	grayDiff: 67,
	width: 42,
	height: 168,
	layers: [1, 2, 3],
	caughtBy: 16777215,
	src: "/api/capture-rate-calculator/clipping-defects-row/0.png",
	coordX: 254524,
	coordY: 3689585,
	chipX: 4,
	chipY: 0,
	mFOVno: 1,
	sFOVno: 1,
	defectNo: 1,
	area: 1,
};

const selectedFovAtomSpy = vi.spyOn(selectedFovAtom, "read");
const selectedFovAtomSetSpy = vi.spyOn(selectedFovAtom, "write");
const selectedFov = {
	imageid: 10,
	mfovno: 0,
	sfovno: 0,
	areano: 0,
	seqno: 0,
	indexX: 0,
	indexY: 0,
	coordX: 0,
	coordY: 0,
	defectNum: undefined,
};
selectedFovAtomSpy.mockReturnValue(selectedFov);

const useGetDefectSpy = vi.spyOn(useGetDefect, "useGetDefect");
const getDefectById = vi.fn(() => dummyDefect);
const useGetDefectSpyDefault = {
	getDefectById,
};

const getDefectSpy = vi.spyOn(getDefect, "getDefect");

const resultNameAtomSpy = vi.spyOn(resultNameAtom, "read");
const resultName = "result-name";
resultNameAtomSpy.mockReturnValue(resultName);

describe("useSelectedDefect", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		getDefectSpy.mockReset();
		useGetDefectSpy.mockReset();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("useSelectedDefect selectedDefectの初期値確認", () => {
		const { result } = renderHook(() => useSelectedDefect(), {
			wrapper,
		});

		expect(result.current.selectedDefect).toBeUndefined();
		expect(selectedFovAtomSetSpy).not.toBeCalled();
	});

	test("useSelectedDefect selectedDefectに値をセットする", () => {
		const { result } = renderHook(() => useSelectedDefect(), {
			wrapper,
		});

		act(() => {
			result.current.setSelectedDefect(dummyDefect);
		});

		expect(result.current.selectedDefect).toEqual(dummyDefect);
		expect(selectedFovAtomSetSpy).toBeCalledWith(
			expect.any(Function),
			expect.any(Function),
			RESET,
		);
	});

	test("setSelectedDefectById selectedDefectがnull以外かつ引数:defectIdの値がselectedDefectに含まれる場合、何もしない", async () => {
		useGetDefectSpy.mockReturnValue(useGetDefectSpyDefault);

		const { result } = renderHook(
			() => {
				const { selectedDefect, setSelectedDefect } = useSelectedDefect();
				const { setSelectedDefectById } = useSetSelectedDefect();
				return { selectedDefect, setSelectedDefect, setSelectedDefectById };
			},
			{
				wrapper,
			},
		);

		await waitFor(() => {
			result.current.setSelectedDefect(dummyDefect);
		});

		await waitFor(() => {
			expect(result.current.selectedDefect).toEqual(dummyDefect);
		});

		await waitFor(() => {
			result.current.setSelectedDefectById(1);
		});

		await waitFor(() => {
			expect(getDefectSpy).not.toBeCalled();
			expect(selectedFovAtomSpy).not.toBeCalled();
		});
	});

	test("setSelectedDefectById 引数:defectIdの値がDefectリストに含まれていたらそれを選択中にする", async () => {
		useGetDefectSpy.mockReturnValue(useGetDefectSpyDefault);
		getDefectSpy.mockReturnValue(
			Promise.resolve({ total: 1, defects: [dummyDefect] }),
		);

		const { result } = renderHook(
			() => {
				const { selectedDefect } = useSelectedDefect();
				const { setSelectedDefectById } = useSetSelectedDefect();
				return { selectedDefect, setSelectedDefectById };
			},
			{
				wrapper,
			},
		);

		await waitFor(() => {
			result.current.setSelectedDefectById(1);
		});

		await waitFor(() => {
			expect(result.current.selectedDefect).toStrictEqual(dummyDefect);
			expect(selectedFovAtomSetSpy).toBeCalledWith(
				expect.any(Function),
				expect.any(Function),
				RESET,
			);
		});
	});

	test("setSelectedDefectById 引数:defectIdの値がDefectリストにDefectリストに含まれていなかったら、getDefectを呼び出す", async () => {
		useGetDefectSpy.mockReturnValue({
			...useGetDefectSpyDefault,
			getDefectById: vi.fn(() => undefined),
		});
		getDefectSpy.mockReturnValue(
			Promise.resolve({ total: 1, defects: [dummyDefect] }),
		);

		const { result } = renderHook(
			() => {
				const { selectedDefect } = useSelectedDefect();
				const { setSelectedDefectById } = useSetSelectedDefect();
				return { selectedDefect, setSelectedDefectById };
			},
			{
				wrapper,
			},
		);

		await waitFor(() => {
			result.current.setSelectedDefectById(1);
		});

		await waitFor(() => {
			expect(result.current.selectedDefect).toEqual(dummyDefect);
			expect(selectedFovAtomSetSpy).toBeCalledWith(
				expect.any(Function),
				expect.any(Function),
				RESET,
			);
		});
	});

	test("setSelectedDefectById 引数:defectIdの値がDefectリストにDefectリストに含まれていないかつgetDefectの取得結果が0件の場合、undefinedをセットする", async () => {
		useGetDefectSpy.mockReturnValue({
			...useGetDefectSpyDefault,
			getDefectById: vi.fn(() => undefined),
		});
		getDefectSpy.mockReturnValue(
			Promise.resolve({ total: 0, defects: [dummyDefect] }),
		);

		const { result } = renderHook(
			() => {
				const { selectedDefect } = useSelectedDefect();
				const { setSelectedDefectById } = useSetSelectedDefect();
				return { selectedDefect, setSelectedDefectById };
			},
			{
				wrapper,
			},
		);

		await waitFor(() => {
			result.current.setSelectedDefectById(1);
		});

		await waitFor(() => {
			expect(result.current.selectedDefect).toBeUndefined();
		});
	});

	test("setSelectedDefectById getDefectがエラーの場合、undefinedをセットする", async () => {
		useGetDefectSpy.mockReturnValue({
			...useGetDefectSpyDefault,
			getDefectById: vi.fn(() => undefined),
		});
		getDefectSpy.mockRejectedValue(new Error("fail"));

		const { result } = renderHook(
			() => {
				const { selectedDefect } = useSelectedDefect();
				const { setSelectedDefectById } = useSetSelectedDefect();
				return { selectedDefect, setSelectedDefectById };
			},
			{
				wrapper,
			},
		);

		await waitFor(() => {
			result.current.setSelectedDefectById(1);
		});

		await waitFor(() => {
			expect(result.current.selectedDefect).toBeUndefined();
			expect(selectedFovAtomSetSpy).not.toBeCalled();
		});
	});
});
