import { cleanup, renderHook, waitFor } from "@testing-library/react";
import {
	afterAll,
	afterEach,
	beforeEach,
	describe,
	expect,
	test,
	vi,
} from "vitest";

import type { DefectRecord } from "~/features/defect-list/types";
import * as getDefect from "~/features/info-and-defect/api/getDefect";
import * as getTestRunDefect from "~/features/info-and-defect/api/getTestRunDefect";
import {
	calcDefectCenterPoint,
	useDefect,
} from "~/features/info-and-defect/hooks/useDefect";
import {
	useMfovnoForSEMImage,
	useSfovnoForSEMImage,
} from "~/features/map/hooks";
import { useResultName } from "~/features/misc/hooks/useResultName";
import * as useTestRunState from "~/features/recipe/hooks";
import * as getFov from "~/features/s-fov-list/api/getFov";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

const defaultData = {
	total: 0,
	defects: [],
	selectedDefect: undefined,
};

const testData = {
	total: 1,
	defects: [
		{
			topLeftX: 1,
			topLeftY: 1,
			bottomRightX: 1,
			bottomRightY: 1,
			abnormality: 8.174,
			defectClass: 0,
			gray: 205,
			grayDiff: 67,
			width: 46,
			height: 160,
			layers: [1, 2],
			caughtBy: 1,
		},
	] as DefectRecord[],
};

const fov1 = {
	imageid: 1,
	defectNum: 2,
	seqno: 1,
	areano: 1,
	mfovno: 1,
	sfovno: 2,
	indexX: 2,
	indexY: 0,
	coordX: 3140215,
	coordY: 7698037,
	sfovX: 12.4,
	sfovY: 10.5,
	nmpix: 2,
	frame: "TVx16",
	offsetX: 100,
	offsetY: 100,
};
const fov2 = {
	imageid: 2,
	defectNum: 5,
	seqno: 1,
	areano: 1,
	mfovno: 1,
	sfovno: 5,
	indexX: 1,
	indexY: 0,
	coordX: 5140215,
	coordY: 7699033,
	sfovX: 12.4,
	sfovY: 10.5,
	nmpix: 2,
	frame: "TVx16",
	offsetX: 200,
	offsetY: 200,
};
const testFovData = { total: 2, fovs: [fov1, fov2] };
const testRunId = "1";
const sFov = undefined;
const layerIdArray: number[] = [1, 2];
const getDefectSpy = vi.spyOn(getDefect, "getDefect");
const getTestRunDefectSpy = vi.spyOn(getTestRunDefect, "getTestRunDefect");
const getFovSpy = vi.spyOn(getFov, "getFov");
const useTestRunStateSpy = vi.spyOn(useTestRunState, "useTestRunState");
describe("useDefect", () => {
	beforeEach(() => {
		getDefectSpy.mockResolvedValue(testData);
		getTestRunDefectSpy.mockResolvedValue(testData);
		getFovSpy.mockResolvedValue(testFovData);
		useTestRunStateSpy.mockReturnValue({ testRunId, sFov });
	});
	afterEach(() => {
		vi.resetAllMocks();
		cleanup();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("初期値がセットされること", async () => {
		const { result } = renderHook(() => useDefect(), {
			wrapper,
		});
		await waitFor(() => {
			expect(result.current.defectList).toStrictEqual(defaultData.defects);
			expect(result.current.total).toStrictEqual(defaultData.total);
			expect(result.current.selectedDefect).toStrictEqual(
				defaultData.selectedDefect,
			);
		});
	});

	test("resultNameが空文字の時は、Defect取得用APIでデータがセットされないこと", async () => {
		const resultName = "";
		const { result, rerender } = renderHook(
			() => {
				const { defectList, total, setDefect } = useDefect();
				const { setResultName } = useResultName();
				return { defectList, total, setResultName, setDefect };
			},
			{
				wrapper,
			},
		);
		await waitFor(() => {
			result.current.setResultName(resultName);
		});
		rerender();
		await waitFor(() => {
			result.current.setDefect();
			expect(getDefectSpy).not.toBeCalled();
			expect(getTestRunDefectSpy).not.toBeCalled();
			expect(result.current.total).toStrictEqual(defaultData.total);
			expect(result.current.defectList).toStrictEqual(defaultData.defects);
		});
	});

	test("mfovnoForSEMImage・mfovnoForSEMImage・sfovnoForSEMImage が設定されていない時は、Defect取得用APIでデータがセットされないこと", async () => {
		const resultName = "name";
		const { result, rerender } = renderHook(
			() => {
				const { defectList, total, setDefect } = useDefect();
				const { setResultName } = useResultName();
				return { defectList, total, setResultName, setDefect };
			},
			{
				wrapper,
			},
		);
		await waitFor(() => {
			result.current.setResultName(resultName);
		});
		rerender();
		await waitFor(() => {
			result.current.setDefect();
			expect(getDefectSpy).not.toBeCalled();
			expect(getTestRunDefectSpy).not.toBeCalled();
			expect(result.current.total).toStrictEqual(defaultData.total);
			expect(result.current.defectList).toStrictEqual(defaultData.defects);
		});
	});

	test("resultName・selectedFov が設定されている場合は、Defect取得用APIでデータがセットされ、defectListが更新されるので再renderされること", async () => {
		const resultName = "name";
		const { result, rerender } = renderHook(
			() => {
				const { defectList, total, setDefect } = useDefect();
				const { setResultName } = useResultName();
				const { setMfovnoForSEMImage } = useMfovnoForSEMImage();
				const { setSfovnoForSEMImage } = useSfovnoForSEMImage();
				return {
					defectList,
					total,
					setResultName,
					setMfovnoForSEMImage,
					setSfovnoForSEMImage,
					setDefect,
				};
			},
			{
				wrapper,
			},
		);
		await waitFor(() => {
			result.current.setResultName(resultName);
			result.current.setMfovnoForSEMImage(fov1.mfovno);
			result.current.setSfovnoForSEMImage(fov1.sfovno);
		});
		rerender();
		await waitFor(() => {
			result.current.setDefect();
			expect(getTestRunDefectSpy).not.toBeCalled();
			expect(getDefectSpy).toBeCalledTimes(1);
			expect(getDefectSpy).toHaveBeenNthCalledWith(
				1,
				{
					target: resultName,
					mfovNo: fov1.mfovno,
					sfovNo: fov1.sfovno,
				},
				new AbortController().signal,
			);
		});
		await waitFor(() => {
			expect(result.current.total).toBe(testData.total);
			expect(result.current.defectList).toStrictEqual(testData.defects);
		});
	});

	test("resultName・sFovnoForSEMImage が設定されている場合は、Defect取得用APIでデータがセットされ、defectListが更新されるので再renderされること(sFOV View画面)", async () => {
		const resultName = "name";
		const { result, rerender } = renderHook(
			() => {
				const { defectList, total, setDefect } = useDefect();
				const { setResultName } = useResultName();
				const { setMfovnoForSEMImage } = useMfovnoForSEMImage();
				const { setSfovnoForSEMImage } = useSfovnoForSEMImage();
				return {
					defectList,
					total,
					setResultName,
					setMfovnoForSEMImage,
					setSfovnoForSEMImage,
					setDefect,
				};
			},
			{
				wrapper,
			},
		);
		await waitFor(() => {
			result.current.setResultName(resultName);
			result.current.setMfovnoForSEMImage(fov1.mfovno);
			result.current.setSfovnoForSEMImage(fov1.sfovno);
		});
		rerender();
		await waitFor(() => {
			result.current.setDefect();
			expect(getDefectSpy).toBeCalledTimes(1);
			expect(getDefectSpy).toHaveBeenNthCalledWith(
				1,
				{
					target: resultName,
					mfovNo: fov1.mfovno,
					sfovNo: fov1.sfovno,
				},
				new AbortController().signal,
			);
		});
		await waitFor(() => {
			expect(result.current.total).toBe(testData.total);
			expect(result.current.defectList).toStrictEqual(testData.defects);
		});
	});

	test("resultNameが更新された場合は、Defect取得用APIの取得処理が呼ばれること", async () => {
		const resultName = "name";
		const updateName = "updateName";
		const { result, rerender } = renderHook(
			() => {
				const { defectList, total, setDefect } = useDefect();
				const { resultName, setResultName } = useResultName();
				const { setMfovnoForSEMImage } = useMfovnoForSEMImage();
				const { setSfovnoForSEMImage } = useSfovnoForSEMImage();
				return {
					defectList,
					total,
					resultName,
					setResultName,
					setMfovnoForSEMImage,
					setSfovnoForSEMImage,
					setDefect,
				};
			},
			{
				wrapper,
			},
		);
		await waitFor(() => {
			result.current.setResultName(resultName);
			result.current.setMfovnoForSEMImage(fov1.mfovno);
			result.current.setSfovnoForSEMImage(fov1.sfovno);
		});
		rerender();
		await waitFor(() => {
			result.current.setDefect();
			expect(getTestRunDefectSpy).not.toBeCalled();
			expect(getDefectSpy).toBeCalledTimes(1);
			expect(getDefectSpy).toHaveBeenNthCalledWith(
				1,
				{
					target: resultName,
					mfovNo: fov1.mfovno,
					sfovNo: fov1.sfovno,
				},
				new AbortController().signal,
			);
		});
		await waitFor(() => {
			expect(result.current.total).toBe(testData.total);
			expect(result.current.defectList).toStrictEqual(testData.defects);
		});

		await waitFor(() => {
			result.current.setResultName(updateName);
		});
		rerender();
		await waitFor(() => {
			expect(result.current.resultName).toStrictEqual(updateName);
		});
		await waitFor(() => {
			// resultName更新で再度renderされる
			result.current.setDefect();
			expect(getTestRunDefectSpy).not.toBeCalled();
			expect(getDefectSpy).toBeCalledTimes(2);
			expect(getDefectSpy).toHaveBeenNthCalledWith(
				2,
				{
					target: updateName,
					mfovNo: fov1.mfovno,
					sfovNo: fov1.sfovno,
				},
				new AbortController().signal,
			);
		});
		await waitFor(() => {
			expect(result.current.total).toBe(testData.total);
			expect(result.current.defectList).toStrictEqual(testData.defects);
		});
	});

	test("mfovnoForSEMImage・sfovnoForSEMImageが更新された場合は、Defect取得用APIの取得処理が呼ばれること", async () => {
		const resultName = "name";
		const { result, rerender } = renderHook(
			() => {
				const { defectList, total, setDefect } = useDefect();
				const { setResultName } = useResultName();
				const { setMfovnoForSEMImage } = useMfovnoForSEMImage();
				const { setSfovnoForSEMImage } = useSfovnoForSEMImage();
				return {
					defectList,
					total,
					setResultName,
					setMfovnoForSEMImage,
					setSfovnoForSEMImage,
					setDefect,
				};
			},
			{
				wrapper,
			},
		);
		await waitFor(() => {
			result.current.setResultName(resultName);
			result.current.setMfovnoForSEMImage(fov1.mfovno);
			result.current.setSfovnoForSEMImage(fov1.sfovno);
		});
		rerender();
		await waitFor(() => {
			result.current.setDefect();
			expect(getTestRunDefectSpy).not.toBeCalled();
			expect(getDefectSpy).toBeCalledTimes(1);
			expect(getDefectSpy).toHaveBeenNthCalledWith(
				1,
				{
					target: resultName,
					mfovNo: fov1.mfovno,
					sfovNo: fov1.sfovno,
				},
				new AbortController().signal,
			);
		});
		await waitFor(() => {
			expect(result.current.total).toBe(testData.total);
			expect(result.current.defectList).toStrictEqual(testData.defects);
		});

		await waitFor(() => {
			result.current.setMfovnoForSEMImage(fov2.mfovno);
			result.current.setSfovnoForSEMImage(fov2.sfovno);
		});
		rerender();
		await waitFor(() => {
			// mfovnoForSEMImage・sfovnoForSEMImage更新で再度renderされる
			// selectedFov更新で再度renderされる
			result.current.setDefect();
			expect(getTestRunDefectSpy).not.toBeCalled();
			expect(getDefectSpy).toBeCalledTimes(2);
			expect(getDefectSpy).toHaveBeenNthCalledWith(
				2,
				{
					target: resultName,
					mfovNo: fov2.mfovno,
					sfovNo: fov2.sfovno,
				},
				new AbortController().signal,
			);
		});
		await waitFor(() => {
			expect(result.current.total).toBe(testData.total);
			expect(result.current.defectList).toStrictEqual(testData.defects);
		});
	});

	test("updateTestRunDefect実行処理で、選択FovNoが0の場合はTestRunDefect取得用APIでデータがセットされないこと", async () => {
		const testRunId = "";
		const sFov = undefined;
		useTestRunStateSpy.mockReturnValue({ testRunId, sFov });
		const resultName = "name";
		const { result, rerender } = renderHook(
			() => {
				const { defectList, total, updateTestRunDefect } = useDefect();
				const { setResultName } = useResultName();
				const { setMfovnoForSEMImage } = useMfovnoForSEMImage();
				const { setSfovnoForSEMImage } = useSfovnoForSEMImage();
				return {
					defectList,
					total,
					setResultName,
					setMfovnoForSEMImage,
					setSfovnoForSEMImage,
					updateTestRunDefect,
				};
			},
			{
				wrapper,
			},
		);
		await waitFor(() => {
			result.current.setResultName(resultName);
			result.current.setMfovnoForSEMImage(0);
			result.current.setSfovnoForSEMImage(0);
		});
		rerender();
		await waitFor(() => {
			result.current.updateTestRunDefect();
			expect(getTestRunDefectSpy).not.toBeCalled();
			expect(getDefectSpy).not.toBeCalled();
		});
		await waitFor(() => {
			expect(result.current.total).toBe(defaultData.total);
			expect(result.current.defectList).toStrictEqual(defaultData.defects);
		});
	});

	test("updateTestRunDefectが実行されると、TestRunDefect取得用APIの取得処理が呼ばれること", async () => {
		const testRunId = "2";
		const sFov = undefined;
		useTestRunStateSpy.mockReturnValue({ testRunId, sFov });
		const resultName = "name";
		const { result, rerender } = renderHook(
			() => {
				const { defectList, total, updateTestRunDefect } = useDefect();
				const { resultName, setResultName } = useResultName();
				const { setMfovnoForSEMImage } = useMfovnoForSEMImage();
				const { setSfovnoForSEMImage } = useSfovnoForSEMImage();
				return {
					defectList,
					total,
					resultName,
					setResultName,
					setMfovnoForSEMImage,
					setSfovnoForSEMImage,
					updateTestRunDefect,
				};
			},
			{
				wrapper,
			},
		);
		await waitFor(() => {
			result.current.setResultName(resultName);
			result.current.setMfovnoForSEMImage(1);
			result.current.setSfovnoForSEMImage(1);
		});
		rerender();
		await waitFor(() => {
			result.current.updateTestRunDefect();
			expect(getTestRunDefectSpy).toBeCalledTimes(1);
			expect(getDefectSpy).not.toBeCalled();
		});
		await waitFor(() => {
			expect(result.current.total).toBe(testData.total);
			expect(result.current.defectList).toStrictEqual(testData.defects);
		});
		// useTestRunDefectsの値がtrueであることの確認
		result.current.updateTestRunDefect();
		rerender();
		await waitFor(() => {
			// TestRunDefect取得用APIは2回目が呼び出される
			expect(getTestRunDefectSpy).toBeCalledTimes(2);
			// useTestRunDefectsがtrueとなっているためDefect取得用APIは呼ばれない
			expect(getDefectSpy).not.toBeCalled();
		});
	});

	test("setSelectedDefectの確認", async () => {
		const expectedSelectedDefect: DefectRecord = {
			defectId: 1,
			topLeftX: 1,
			topLeftY: 1,
			bottomRightX: 10,
			bottomRightY: 10,
			abnormality: 2,
			defectClass: 0,
			gray: 3,
			grayDiff: 4,
			width: 100,
			height: 50,
			layers: [3, 4],
			caughtBy: 1,
			src: "sfov-thumbnail-clip.png",
			coordX: 254524,
			coordY: 3689585,
			chipX: 4,
			chipY: 0,
			mFOVno: 1,
			sFOVno: 1,
			defectNo: 1,
			area: 1,
		};
		const { result, rerender } = renderHook(() => useDefect(), {
			wrapper,
		});
		await waitFor(() => {
			expect(result.current.selectedDefect).toBeUndefined();
			result.current.setSelectedDefect(expectedSelectedDefect);
		});
		rerender();
		await waitFor(() => {
			expect(result.current.selectedDefect).toStrictEqual(
				expectedSelectedDefect,
			);
		});
	});

	test("calcDefectCenterPoint", () => {
		const defect: DefectRecord = {
			defectId: 0,
			topLeftX: 100,
			topLeftY: 100,
			bottomRightX: 200,
			bottomRightY: 200,
			abnormality: 0,
			defectClass: 0,
			gray: 0,
			grayDiff: 0,
			width: 0,
			height: 0,
			layers: [],
			caughtBy: 0,
			src: "",
			coordX: 0,
			coordY: 0,
			chipX: 0,
			chipY: 0,
			mFOVno: 0,
			sFOVno: 0,
			defectNo: 0,
			area: 0,
		};
		const expectX =
			defect.topLeftX + Math.abs(defect.bottomRightX - defect.topLeftX) / 2;
		const expectY =
			defect.topLeftY + Math.abs(defect.bottomRightY - defect.topLeftY) / 2;
		const center = calcDefectCenterPoint(defect);
		expect(center.x).toBe(expectX);
		expect(center.y).toBe(expectY);
	});
});
