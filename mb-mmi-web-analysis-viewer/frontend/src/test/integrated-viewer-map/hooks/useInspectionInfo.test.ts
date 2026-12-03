import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import type { DefectRecord } from "~/features/defect-list/types";
import * as chipHeatMapCountsModule from "~/features/integrated-viewer-map/api/getChipHeatMapCounts";
import * as getFovModule from "~/features/s-fov-list/api/getFov";
import type { Fov } from "~/features/s-fov-list/types";
import * as getMpsModule from "~/features/map/api/getMps";
import type { ResultArea } from "~/features/map/types";
import * as getResultsModule from "~/features/job-manager-info/api/getResults";
import type { Result } from "~/features/job-manager-info/types";
import * as getResultsRecordModule from "~/features/misc/api/getResultsRecord";
import type { ResultsRecord } from "~/features/misc/types";
import * as useResultNameModule from "~/features/misc/hooks/useResultName";
import * as useSelectedDefectModule from "~/features/misc/hooks/useSelectedDefect";
import { toPagingQueryParam } from "~/features/misc/types/pagingQueryParam";
import * as getFovInfoModule from "~/features/recipe/api/getFovInfo";
import type { modeFov } from "~/features/recipe/types/modeFov";
import * as useFovListModule from "~/features/s-fov-list/hooks/useFovList";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";
import { useInspectionInfo } from "~/features/integrated-viewer-map/hooks/useInspectionInfo";

const resultName = "result-1";
const nextResultName = "result-2";
const selectedFov: Fov = {
	imageid: 1,
	mfovno: 2,
	sfovno: 3,
	areano: 4,
	seqno: 1,
	indexX: 0,
	indexY: 0,
	coordX: 0,
	coordY: 0,
	defectNum: 0,
};
const secondFov: Fov = { ...selectedFov, mfovno: 5, sfovno: 6, areano: 7 };
const selectedDefect: DefectRecord = {
	defectId: 1,
	topLeftX: 0,
	topLeftY: 0,
	bottomRightX: 1,
	bottomRightY: 1,
	abnormality: 0,
	defectClass: 0,
	gray: 0,
	grayDiff: 0,
	width: 1,
	height: 1,
	layers: [],
	caughtBy: 0,
	src: "",
	coordX: 0,
	coordY: 0,
	chipX: 0,
	chipY: 0,
	mFOVno: 5,
	sFOVno: 6,
	defectNo: 1,
	area: 0,
};
const result = {
	name: resultName,
	recipe: "Recipe A",
	lotID: "LOT-1",
	slotNo: 0,
	jobType: "Inspection",
	processTime: 62,
} as Result;
const makeArea = (
	areaNo: number,
	fovWidth: number,
	fovHeight: number,
	imageMfovCount: number | null = null,
): ResultArea => ({ areaNo, fovWidth, fovHeight, imageMfovCount });
const resultRecord = {
	toolData: "tool",
	class: "class",
	defectCount: 0,
	defectDensity: 0,
};
const fovInfo: modeFov = {
	imageNo: 1,
	mfovNo: 2,
	sfovNo: 3,
	areaNo: 4,
	chipX: 0,
	chipY: 0,
	sfovX: 0,
	sfovY: 0,
	seqNo: 1,
	pixelSize: 4,
	scanMode: "TVx16",
	frame: 0,
};

const resultNameSpy = vi.spyOn(useResultNameModule, "useResultName");
const fovListSpy = vi.spyOn(useFovListModule, "useFovList");
const selectedDefectSpy = vi.spyOn(
	useSelectedDefectModule,
	"useSelectedDefect",
);
const getResultsSpy = vi.spyOn(getResultsModule, "getResults");
const getChipHeatMapCountsSpy = vi
	.spyOn(chipHeatMapCountsModule, "getChipHeatMapCounts")
	.mockResolvedValue([]);
const getFovSpy = vi.spyOn(getFovModule, "getFov");
const getResultsRecordSpy = vi.spyOn(
	getResultsRecordModule,
	"getResultsRecord",
);
const getMpsSpy = vi.spyOn(getMpsModule, "getMps");
const getFovInfoSpy = vi.spyOn(getFovInfoModule, "getFovInfo");

const setInputs = (
	name = resultName,
	fov: typeof selectedFov | null = selectedFov,
	defect?: DefectRecord,
): void => {
	resultNameSpy.mockReturnValue({
		resultName: name,
		toolData: "tool",
		setResultName: vi.fn(),
	});
	fovListSpy.mockReturnValue({
		total: fov ? 1 : 0,
		fovList: fov ? [fov] : [],
		pagination: { page: 0, pageSize: 10000 },
		selectedFov: fov ?? undefined,
		selectedFovListForTraining: [],
		getFovByFovNo: vi.fn(),
	});
	selectedDefectSpy.mockReturnValue({
		selectedDefect: defect,
		setSelectedDefect: vi.fn(),
	});
};

const mockBaseRequests = (name = resultName): void => {
	getResultsSpy.mockResolvedValue({ results: [{ ...result, name }] });
	getResultsRecordSpy.mockResolvedValue(resultRecord);
	getMpsSpy.mockResolvedValue([makeArea(4, 1000, 1200)]);
	getFovInfoSpy.mockResolvedValue(fovInfo);
};

beforeEach(() => {
	getChipHeatMapCountsSpy.mockReset();
	getChipHeatMapCountsSpy.mockResolvedValue([]);
});

afterEach(() => {
	cleanup();
	vi.clearAllMocks();
});

describe("useInspectionInfo", () => {
	test("countがあるChipを数え、同じレスポンスから両方のDie数を作る", async () => {
		setInputs();
		mockBaseRequests();
		getResultsRecordSpy.mockResolvedValue({ ...resultRecord, defectCount: 17 });
		getChipHeatMapCountsSpy.mockResolvedValue([
			{ chipX: 0, chipY: 0, count: 3 },
			{ chipX: 1, chipY: 0, count: 2 },
			{ chipX: 2, chipY: 0, count: 0 },
		]);

		const { result: hookResult } = renderHook(() => useInspectionInfo(), { wrapper });
		await waitFor(() =>
			expect(hookResult.current.values).toMatchObject({
				inspectionDieCount: "3",
				defectDieCount: "2",
				defectCount: "17",
			}),
		);
		expect(getChipHeatMapCountsSpy).toHaveBeenCalledOnce();
		expect(getChipHeatMapCountsSpy).toHaveBeenCalledWith(
			resultName,
			expect.any(AbortSignal),
		);
	});

	test("全Chipに欠陥がない場合も検査数と欠陥Die数の0を表示する", async () => {
		setInputs();
		mockBaseRequests();
		getChipHeatMapCountsSpy.mockResolvedValue([
			{ chipX: 0, chipY: 0, count: 0 },
			{ chipX: 1, chipY: 0, count: 0 },
		]);

		const { result: hookResult } = renderHook(() => useInspectionInfo(), { wrapper });
		await waitFor(() =>
			expect(hookResult.current.values).toMatchObject({
				inspectionDieCount: "2",
				defectDieCount: "0",
			}),
		);
	});

	test("Chip件数APIの成功した空配列は0として表示する", async () => {
		setInputs();
		mockBaseRequests();
		getChipHeatMapCountsSpy.mockResolvedValue([]);

		const { result: hookResult } = renderHook(() => useInspectionInfo(), { wrapper });
		await waitFor(() =>
			expect(hookResult.current.values).toMatchObject({
				inspectionDieCount: "0",
				defectDieCount: "0",
			}),
		);
	});

	test("Chip件数APIの失敗は空欄で、他の取得済み値は維持する", async () => {
		setInputs();
		mockBaseRequests();
		getChipHeatMapCountsSpy.mockRejectedValueOnce(new Error("failed"));

		const { result: hookResult } = renderHook(() => useInspectionInfo(), { wrapper });
		await waitFor(() =>
			expect(hookResult.current.values).toMatchObject({
				inspectionDieCount: "",
				defectDieCount: "",
				defectCount: "0",
				defectDensity: "0",
				inspectionArea: "1200000",
			}),
		);
	});

	test("ResultName変更時は件数を切り替え、旧responseを採用しない", async () => {
		setInputs();
		mockBaseRequests();
		let resolveOldCounts:
			| ((value: { chipX: number; chipY: number; count: number }[]) => void)
			| undefined;
		getChipHeatMapCountsSpy
			.mockImplementationOnce(
				() =>
					new Promise((resolve) => {
						resolveOldCounts = resolve;
					}),
			)
			.mockResolvedValueOnce([
				{ chipX: 0, chipY: 0, count: 2 },
				{ chipX: 1, chipY: 0, count: 0 },
			]);

		const { result: hookResult, rerender } = renderHook(
			() => useInspectionInfo(),
			{ wrapper },
		);
		await waitFor(() => expect(getChipHeatMapCountsSpy).toHaveBeenCalledTimes(1));
		const oldSignal = getChipHeatMapCountsSpy.mock.calls[0][1];
		expect(hookResult.current.values.inspectionDieCount).toBe("");
		expect(hookResult.current.values.defectDieCount).toBe("");

		setInputs(nextResultName);
		mockBaseRequests(nextResultName);
		rerender();
		expect(oldSignal.aborted).toBe(true);
		expect(hookResult.current.values.inspectionDieCount).toBe("");
		expect(hookResult.current.values.defectDieCount).toBe("");
		await waitFor(() =>
			expect(hookResult.current.values).toMatchObject({
				inspectionDieCount: "2",
				defectDieCount: "1",
			}),
		);
		expect(getChipHeatMapCountsSpy).toHaveBeenCalledTimes(2);
		expect(getChipHeatMapCountsSpy).toHaveBeenNthCalledWith(
			2,
			nextResultName,
			expect.any(AbortSignal),
		);

		await act(async () => {
			resolveOldCounts?.([{ chipX: 9, chipY: 9, count: 99 }]);
		});
		expect(hookResult.current.values).toMatchObject({
			inspectionDieCount: "2",
			defectDieCount: "1",
		});
	});

	test("ResultName変更後のloading中は旧ResultのDie数を表示しない", async () => {
		setInputs();
		mockBaseRequests();
		let resolveNextCounts:
			| ((value: { chipX: number; chipY: number; count: number }[]) => void)
			| undefined;
		getChipHeatMapCountsSpy
			.mockResolvedValueOnce([
				{ chipX: 0, chipY: 0, count: 3 },
				{ chipX: 1, chipY: 0, count: 2 },
				{ chipX: 2, chipY: 0, count: 0 },
			])
			.mockImplementationOnce(
				() =>
					new Promise((resolve) => {
						resolveNextCounts = resolve;
					}),
			);

		const { result: hookResult, rerender } = renderHook(
			() => useInspectionInfo(),
			{ wrapper },
		);
		await waitFor(() =>
			expect(hookResult.current.values).toMatchObject({
				inspectionDieCount: "3",
				defectDieCount: "2",
			}),
		);

		setInputs(nextResultName);
		mockBaseRequests(nextResultName);
		rerender();
		await waitFor(() => expect(getChipHeatMapCountsSpy).toHaveBeenCalledTimes(2));
		expect(hookResult.current.values.inspectionDieCount).toBe("");
		expect(hookResult.current.values.defectDieCount).toBe("");

		await act(async () => {
			resolveNextCounts?.([
				{ chipX: 0, chipY: 0, count: 1 },
				{ chipX: 1, chipY: 0, count: 4 },
				{ chipX: 2, chipY: 0, count: 0 },
				{ chipX: 3, chipY: 0, count: 2 },
			]);
		});
		await waitFor(() =>
			expect(hookResult.current.values).toMatchObject({
				inspectionDieCount: "4",
				defectDieCount: "3",
			}),
		);
	});

	test.each([
		{ caseName: "有効値", waferId: "WAFER-001", expected: "WAFER-001" },
		{ caseName: "空文字", waferId: "", expected: "" },
		{ caseName: "null", waferId: null, expected: "" },
		{ caseName: "フィールド省略", expected: "" },
	])("recordのWaferID $caseName を表示値へ反映する", async ({ waferId, expected }) => {
		setInputs();
		mockBaseRequests();
		getResultsRecordSpy.mockResolvedValue({
			...resultRecord,
			defectCount: 17,
			defectDensity: 1.5,
			...(waferId === undefined ? {} : { waferId }),
		});
		getChipHeatMapCountsSpy.mockResolvedValue([
			{ chipX: 0, chipY: 0, count: 2 },
			{ chipX: 1, chipY: 0, count: 0 },
		]);

		const { result: hookResult } = renderHook(() => useInspectionInfo(), { wrapper });
		await waitFor(() =>
			expect(hookResult.current.values.waferId).toBe(expected),
		);
		expect(hookResult.current.values).toMatchObject({
			defectCount: "17",
			defectDensity: "1.5",
			inspectionDieCount: "2",
			defectDieCount: "1",
			inspectionArea: "1200000",
		});
	});

	test("ResultName変更中は旧WaferIDを隠し、成功後は新Resultの値を表示する", async () => {
		setInputs();
		mockBaseRequests();
		let resolveNextRecord: ((value: ResultsRecord) => void) | undefined;
		getResultsRecordSpy
			.mockResolvedValueOnce({ ...resultRecord, waferId: "WAFER-A" })
			.mockImplementationOnce(
				() =>
					new Promise((resolve) => {
						resolveNextRecord = resolve;
					}),
			);

		const { result: hookResult, rerender } = renderHook(
			() => useInspectionInfo(),
			{ wrapper },
		);
		await waitFor(() =>
			expect(hookResult.current.values.waferId).toBe("WAFER-A"),
		);

		setInputs(nextResultName);
		rerender();
		await waitFor(() => expect(getResultsRecordSpy).toHaveBeenCalledTimes(2));
		expect(getResultsRecordSpy.mock.calls[0][1].aborted).toBe(true);
		expect(hookResult.current.values.waferId).toBe("");

		await act(async () => {
			resolveNextRecord?.({ ...resultRecord, waferId: "WAFER-B" });
		});
		await waitFor(() =>
			expect(hookResult.current.values.waferId).toBe("WAFER-B"),
		);
	});

	test("record API errorではWaferIDは空欄で、独立取得値を維持する", async () => {
		setInputs();
		mockBaseRequests();
		getResultsRecordSpy.mockRejectedValueOnce(new Error("failed"));
		getChipHeatMapCountsSpy.mockResolvedValue([
			{ chipX: 0, chipY: 0, count: 2 },
			{ chipX: 1, chipY: 0, count: 0 },
		]);

		const { result: hookResult } = renderHook(() => useInspectionInfo(), { wrapper });
		await waitFor(() =>
			expect(hookResult.current.values).toMatchObject({
				waferId: "",
				defectCount: "",
				defectDensity: "",
				inspectionDieCount: "2",
				defectDieCount: "1",
				inspectionArea: "1200000",
			}),
		);
	});

	test("ResultNameが空ならChip件数APIを呼ばず、件数は空欄", async () => {
		setInputs("");

		const { result: hookResult } = renderHook(() => useInspectionInfo(), { wrapper });
		await waitFor(() => {
			expect(hookResult.current.values.inspectionDieCount).toBe("");
			expect(hookResult.current.values.defectDieCount).toBe("");
			expect(hookResult.current.values.throughput).toBe("");
		});
		expect(getChipHeatMapCountsSpy).not.toHaveBeenCalled();
	});

	test("unmount時にChip件数取得を中断する", async () => {
		setInputs();
		mockBaseRequests();
		getChipHeatMapCountsSpy.mockImplementationOnce(
			() => new Promise(() => undefined),
		);

		const { unmount } = renderHook(() => useInspectionInfo(), { wrapper });
		await waitFor(() => expect(getChipHeatMapCountsSpy).toHaveBeenCalledOnce());
		const signal = getChipHeatMapCountsSpy.mock.calls[0][1];
		unmount();
		expect(signal.aborted).toBe(true);
	});

	test("取得したResult・Record・選択FOVから表示値を作る", async () => {
		setInputs();
		mockBaseRequests();

		const { result: hookResult } = renderHook(() => useInspectionInfo(), { wrapper });
		await waitFor(() => {
			expect(hookResult.current.values).toMatchObject({
				recipeName: "Recipe A",
				scanMode: "TVx16",
				inspectionArea: "1200000",
			});
		});
		expect(getFovSpy).not.toHaveBeenCalled();

		expect(getResultsSpy).toHaveBeenCalledWith(
			{
				start: 0,
				limit: 1,
				filter: { items: [{ field: "name", operator: "=", value: resultName }] },
			},
			expect.any(AbortSignal),
		);
		expect(getResultsRecordSpy).toHaveBeenCalledWith(
			resultName,
			expect.any(AbortSignal),
		);
		expect(getMpsSpy).toHaveBeenCalledWith(resultName, expect.any(AbortSignal));
		expect(getFovInfoSpy).toHaveBeenCalledWith(
			{ resultName, mFovNo: 2, sFovNo: 3 },
			expect.any(AbortSignal),
		);
		expect(hookResult.current.values).toMatchObject({
			lotId: "LOT-1",
			slotNo: "0",
			pixelSize: "4",
			frame: "0",
			jobType: "Inspection",
			processTime: "00:01:02",
			defectCount: "0",
			defectDensity: "0",
			waferId: "",
				carrierId: "",
				clock: "",
			throughput: "",
		});
	});

	test("ResultNameが空なら全検査情報を空欄にする", async () => {
		setInputs("");

		const { result: hookResult } = renderHook(() => useInspectionInfo(), {
			wrapper,
		});
		expect(hookResult.current.values).toEqual({
			recipeName: "",
			lotId: "",
			waferId: "",
			carrierId: "",
			slotNo: "",
			scanMode: "",
			pixelSize: "",
			clock: "",
			frame: "",
			inspectionDieCount: "",
			jobType: "",
			processTime: "",
			defectCount: "",
			defectDieCount: "",
			defectDensity: "",
			inspectionArea: "",
			throughput: "",
		});
		expect(getResultsSpy).not.toHaveBeenCalled();
		expect(getResultsRecordSpy).not.toHaveBeenCalled();
		expect(getChipHeatMapCountsSpy).not.toHaveBeenCalled();
		expect(getMpsSpy).not.toHaveBeenCalled();
		expect(getFovInfoSpy).not.toHaveBeenCalled();
	});

	test("指定ResultがResults APIの応答になければResult由来の値は空欄", async () => {
		setInputs();
		mockBaseRequests();
		getResultsSpy.mockResolvedValue({
			results: [{ ...result, name: nextResultName }],
		});

		const { result: hookResult } = renderHook(() => useInspectionInfo(), {
			wrapper,
		});
		await waitFor(() => expect(getResultsSpy).toHaveBeenCalled());
		expect(hookResult.current.values).toMatchObject({
			recipeName: "",
			lotId: "",
			slotNo: "",
			jobType: "",
			processTime: "",
			throughput: "",
			waferId: "",
			defectCount: "0",
			inspectionArea: "1200000",
		});
	});

	test("FOV詳細APIだけが失敗しても独立取得値を維持する", async () => {
		setInputs();
		mockBaseRequests();
		getResultsSpy.mockResolvedValue({
			results: [{ ...result, processTime: 91 }],
		});
		getResultsRecordSpy.mockResolvedValue({
			...resultRecord,
			waferId: "WAFER-OK",
			defectCount: 5,
			defectDensity: 2,
		});
		getChipHeatMapCountsSpy.mockResolvedValue([
			{ chipX: 0, chipY: 0, count: 3 },
			{ chipX: 1, chipY: 0, count: 0 },
		]);
		getMpsSpy.mockResolvedValue([makeArea(4, 1, 1, 1)]);
		getFovInfoSpy.mockRejectedValueOnce(new Error("failed"));

		const { result: hookResult } = renderHook(() => useInspectionInfo(), {
			wrapper,
		});
		await waitFor(() =>
			expect(hookResult.current.values).toMatchObject({
				recipeName: "Recipe A",
				lotId: "LOT-1",
				waferId: "WAFER-OK",
				defectCount: "5",
				defectDensity: "2",
				inspectionDieCount: "2",
				defectDieCount: "1",
				inspectionArea: "1",
				throughput: "1 µm²/s",
				scanMode: "",
				pixelSize: "",
				frame: "",
			}),
		);
	});

	test("API失敗は空欄になり、選択FOVなしでは詳細を取得しない", async () => {
		setInputs(resultName, null);
		getResultsSpy.mockRejectedValue(new Error("failed"));
		getResultsRecordSpy.mockRejectedValue(new Error("failed"));
		getMpsSpy.mockRejectedValue(new Error("failed"));

		const { result: hookResult } = renderHook(() => useInspectionInfo(), { wrapper });
		await waitFor(() => expect(getMpsSpy).toHaveBeenCalled());
		expect(hookResult.current.values.recipeName).toBe("");
		expect(hookResult.current.values.defectCount).toBe("");
		expect(hookResult.current.values.defectDensity).toBe("");
		expect(hookResult.current.values.scanMode).toBe("");
		expect(getFovInfoSpy).not.toHaveBeenCalled();
	});

	test("FOV変更時は前の詳細を使わず、新しいFOV値を表示する", async () => {
		setInputs();
		mockBaseRequests();
		let resolveOldFov: (value: modeFov) => void = () => undefined;
		getFovInfoSpy
			.mockImplementationOnce(
				() =>
					new Promise((resolve) => {
						resolveOldFov = resolve;
					}),
			)
			.mockResolvedValueOnce({ ...fovInfo, mfovNo: 5, sfovNo: 6, scanMode: "New" });

		const { result: hookResult, rerender } = renderHook(() => useInspectionInfo(), {
			wrapper,
		});
		await waitFor(() => expect(getFovInfoSpy).toHaveBeenCalledTimes(1));
		fovListSpy.mockReturnValue({
			total: 1,
			fovList: [secondFov],
			pagination: { page: 0, pageSize: 10000 },
			selectedFov: secondFov,
			selectedFovListForTraining: [],
			getFovByFovNo: vi.fn(),
		});
		rerender();
		await waitFor(() => expect(hookResult.current.values.scanMode).toBe("New"));
		await act(async () => {
			resolveOldFov(fovInfo);
		});
		expect(hookResult.current.values.scanMode).toBe("New");
		expect(hookResult.current.values.inspectionArea).toBe("");
	});

	test("selectedDefectのFOV番号からAreaを特定する", async () => {
		setInputs(resultName, null, selectedDefect);
		mockBaseRequests();
		getMpsSpy.mockResolvedValue([
			makeArea(4, 1000, 1200),
			makeArea(7, 12, 15),
		]);
		getFovSpy.mockResolvedValue({ total: 2, fovs: [selectedFov, secondFov] });

		const { result: hookResult } = renderHook(() => useInspectionInfo(), { wrapper });
		await waitFor(() =>
			expect(hookResult.current.values.inspectionArea).toBe("180"),
		);

		const query = toPagingQueryParam(undefined, [], {
			items: [
				{ field: "mfovno", operator: "=", value: selectedDefect.mFOVno },
				{ field: "sfovno", operator: "=", value: selectedDefect.sFOVno },
			],
			logicOperator: "and",
		});
		expect(getFovSpy).toHaveBeenCalledWith(
			resultName,
			query,
			expect.any(AbortSignal),
		);
		expect(getFovInfoSpy).not.toHaveBeenCalled();
	});

	test("selectedFovはselectedDefectより優先される", async () => {
		setInputs(resultName, selectedFov, selectedDefect);
		mockBaseRequests();

		const { result: hookResult } = renderHook(() => useInspectionInfo(), { wrapper });
		await waitFor(() =>
			expect(hookResult.current.values.inspectionArea).toBe("1200000"),
		);
		expect(getFovSpy).not.toHaveBeenCalled();
	});

	test("一致するFOVがなければ以前の面積を残さない", async () => {
		setInputs();
		mockBaseRequests();
		getFovSpy.mockResolvedValue({ total: 0, fovs: [] });

		const { result: hookResult, rerender } = renderHook(
			() => useInspectionInfo(),
			{ wrapper },
		);
		await waitFor(() =>
			expect(hookResult.current.values.inspectionArea).toBe("1200000"),
		);

		setInputs(resultName, null, selectedDefect);
		rerender();
		expect(hookResult.current.values.inspectionArea).toBe("");
		await waitFor(() => expect(getFovSpy).toHaveBeenCalled());
		expect(hookResult.current.values.inspectionArea).toBe("");
	});

	test("FOV一覧取得に失敗した場合は空欄", async () => {
		setInputs(resultName, null, selectedDefect);
		mockBaseRequests();
		getFovSpy.mockRejectedValue(new Error("failed"));

		const { result: hookResult } = renderHook(() => useInspectionInfo(), { wrapper });
		await waitFor(() => expect(getFovSpy).toHaveBeenCalled());
		expect(hookResult.current.values.inspectionArea).toBe("");
	});

	test("一致するFOVに対応するAreaがなければ空欄", async () => {
		setInputs(resultName, null, selectedDefect);
		mockBaseRequests();
		getMpsSpy.mockResolvedValue([makeArea(4, 1000, 1200)]);
		getFovSpy.mockResolvedValue({ total: 1, fovs: [secondFov] });

		const { result: hookResult } = renderHook(() => useInspectionInfo(), { wrapper });
		await waitFor(() => expect(getFovSpy).toHaveBeenCalled());
		expect(hookResult.current.values.inspectionArea).toBe("");
	});

	test("両選択がなければ空欄", async () => {
		setInputs(resultName, null);
		mockBaseRequests();

		const { result: hookResult } = renderHook(() => useInspectionInfo(), { wrapper });
		await waitFor(() => expect(getMpsSpy).toHaveBeenCalled());
		expect(hookResult.current.values.inspectionArea).toBe("");
		expect(getFovSpy).not.toHaveBeenCalled();
	});

	test("ResultName変更後は新しいFOV応答だけを使用する", async () => {
		setInputs(resultName, null, selectedDefect);
		mockBaseRequests();
		getMpsSpy.mockResolvedValue([
			makeArea(4, 1000, 1200),
			makeArea(7, 12, 15),
		]);
		let resolveOldFovs: ((value: { total: number; fovs: Fov[] }) => void) | undefined;
		getFovSpy
			.mockImplementationOnce(
				() =>
					new Promise((resolve) => {
						resolveOldFovs = resolve;
					}),
			)
			.mockResolvedValueOnce({ total: 1, fovs: [secondFov] });

		const { result: hookResult, rerender } = renderHook(
			() => useInspectionInfo(),
			{ wrapper },
		);
		await waitFor(() => expect(getFovSpy).toHaveBeenCalledTimes(1));

		setInputs(nextResultName, null, selectedDefect);
		mockBaseRequests(nextResultName);
		getMpsSpy.mockResolvedValue([
			makeArea(4, 1000, 1200),
			makeArea(7, 12, 15),
		]);
		rerender();
		expect(hookResult.current.values.inspectionArea).toBe("");
		await waitFor(() =>
			expect(hookResult.current.values.inspectionArea).toBe("180"),
		);
		expect(getFovSpy).toHaveBeenNthCalledWith(
			2,
			nextResultName,
			expect.any(String),
			expect.any(AbortSignal),
		);

		await act(async () => {
			resolveOldFovs?.({ total: 1, fovs: [selectedFov] });
		});
		expect(hookResult.current.values.inspectionArea).toBe("180");
	});

	test("欠陥選択変更時は新しいFOVだけを使い、面積を一度空にする", async () => {
		setInputs(resultName, null, {
			...selectedDefect,
			mFOVno: selectedFov.mfovno,
			sFOVno: selectedFov.sfovno,
		});
		mockBaseRequests();
		getMpsSpy.mockResolvedValue([
			makeArea(4, 1000, 1200),
			makeArea(7, 12, 15),
		]);
		getFovSpy
			.mockResolvedValueOnce({ total: 1, fovs: [selectedFov] })
			.mockResolvedValueOnce({ total: 1, fovs: [secondFov] });

		const { result: hookResult, rerender } = renderHook(
			() => useInspectionInfo(),
			{ wrapper },
		);
		await waitFor(() =>
			expect(hookResult.current.values.inspectionArea).toBe("1200000"),
		);

		setInputs(resultName, null, selectedDefect);
		rerender();
		expect(hookResult.current.values.inspectionArea).toBe("");
		await waitFor(() =>
			expect(hookResult.current.values.inspectionArea).toBe("180"),
		);
		expect(getFovSpy).toHaveBeenCalledTimes(2);
		const query = toPagingQueryParam(undefined, [], {
			items: [
				{ field: "mfovno", operator: "=", value: selectedDefect.mFOVno },
				{ field: "sfovno", operator: "=", value: selectedDefect.sFOVno },
			],
			logicOperator: "and",
		});
		expect(getFovSpy).toHaveBeenNthCalledWith(
			2,
			resultName,
			query,
			expect.any(AbortSignal),
		);
	});

	test("unmount時にfallback FOV一覧取得を中断する", async () => {
		setInputs(resultName, null, selectedDefect);
		mockBaseRequests();
		getFovSpy.mockImplementation(() => new Promise(() => undefined));

		const { unmount } = renderHook(() => useInspectionInfo(), { wrapper });
		await waitFor(() => expect(getFovSpy).toHaveBeenCalled());
		const signal = getFovSpy.mock.calls[0][2];
		unmount();
		expect(signal.aborted).toBe(true);
	});

	test("対象ResultのArea別mFOV数からスループットを計算する", async () => {
		setInputs(resultName, { ...selectedFov, areano: 1 });
		mockBaseRequests();
		getResultsSpy.mockResolvedValue({
			results: [{ ...result, status: 1, processTime: 635 }],
		});
		getMpsSpy.mockResolvedValue([
			makeArea(1, 12.3, 10.704, 0),
			makeArea(2, 12.3, 10.704, 1740),
		]);

		const { result: hookResult } = renderHook(() => useInspectionInfo(), {
			wrapper,
		});
		await waitFor(() =>
			expect(hookResult.current.values.throughput).toBe(
				"32,829.792 µm²/s",
			),
		);
		expect(hookResult.current.values.inspectionArea).toBe("131.6592");
	});

	test("selectedDefect fallbackでArea別集計からスループットを計算する", async () => {
		setInputs(resultName, null, selectedDefect);
		mockBaseRequests();
		getResultsSpy.mockResolvedValue({
			results: [{ ...result, processTime: 2 }],
		});
		getMpsSpy.mockResolvedValue([
			makeArea(4, 2, 3, 4),
			makeArea(7, 12, 15, 1),
		]);
		getFovSpy.mockResolvedValue({ total: 1, fovs: [secondFov] });

		const { result: hookResult } = renderHook(() => useInspectionInfo(), {
			wrapper,
		});
		await waitFor(() =>
			expect(hookResult.current.values.throughput).toBe("9,282 µm²/s"),
		);
		expect(hookResult.current.values).toMatchObject({
			inspectionArea: "180",
			throughput: "9,282 µm²/s",
			scanMode: "",
			pixelSize: "",
			frame: "",
		});
		expect(getFovInfoSpy).not.toHaveBeenCalled();
	});

	test("複数Areaの撮像面積を合算する", async () => {
		setInputs();
		mockBaseRequests();
		getResultsSpy.mockResolvedValue({
			results: [{ ...result, processTime: 2 }],
		});
		getMpsSpy.mockResolvedValue([
			makeArea(1, 2, 3, 4),
			makeArea(2, 1, 2, 5),
		]);

		const { result: hookResult } = renderHook(() => useInspectionInfo(), {
			wrapper,
		});
		await waitFor(() =>
			expect(hookResult.current.values.throughput).toBe("1,547 µm²/s"),
		);
	});

	test("全Areaのcountが0なら0を表示する", async () => {
		setInputs();
		mockBaseRequests();
		getMpsSpy.mockResolvedValue([makeArea(1, 12.3, 10.704, 0)]);

		const { result: hookResult } = renderHook(() => useInspectionInfo(), {
			wrapper,
		});
		await waitFor(() =>
			expect(hookResult.current.values.throughput).toBe("0 µm²/s"),
		);
	});

	test.each([
		{ caseName: "null", value: null },
		{ caseName: "undefined", value: undefined },
		{ caseName: "NaN", value: Number.NaN },
		{ caseName: "Infinity", value: Number.POSITIVE_INFINITY },
		{ caseName: "負数", value: -1 },
	])("imageMfovCountが$valueなら空欄", async ({ value }) => {
		setInputs();
		mockBaseRequests();
		getMpsSpy.mockResolvedValue([
			{
				...makeArea(1, 12.3, 10.704, 1),
				imageMfovCount: value,
			} as ResultArea,
		]);

		const { result: hookResult } = renderHook(() => useInspectionInfo(), {
			wrapper,
		});
		await waitFor(() => expect(getMpsSpy).toHaveBeenCalled());
		expect(hookResult.current.values.throughput).toBe("");
	});

	test.each([
		null,
		0,
		-1,
		Number.NaN,
		Number.POSITIVE_INFINITY,
	])("processTimeが%sならスループットは空欄", async (processTime) => {
		setInputs();
		mockBaseRequests();
		getResultsSpy.mockResolvedValue({
			results: [{ ...result, processTime }],
		});
		getMpsSpy.mockResolvedValue([makeArea(1, 12.3, 10.704, 1)]);

		const { result: hookResult } = renderHook(() => useInspectionInfo(), {
			wrapper,
		});
		await waitFor(() => expect(getMpsSpy).toHaveBeenCalled());
		expect(hookResult.current.values.throughput).toBe("");
	});

	test("processTimeフィールドが欠落した場合もスループットは空欄", async () => {
		setInputs();
		mockBaseRequests();
		const resultWithoutProcessTime = { ...result };
		Reflect.deleteProperty(resultWithoutProcessTime, "processTime");
		expect("processTime" in resultWithoutProcessTime).toBe(false);
		getResultsSpy.mockResolvedValue({ results: [resultWithoutProcessTime] });
		getMpsSpy.mockResolvedValue([makeArea(1, 12.3, 10.704, 1)]);

		const { result: hookResult } = renderHook(() => useInspectionInfo(), {
			wrapper,
		});
		await waitFor(() => expect(getMpsSpy).toHaveBeenCalled());
		expect(hookResult.current.values.throughput).toBe("");
	});

	test.each([
		{ caseName: "Area一覧なし", areas: [] },
		{
			caseName: "幅がnull",
			areas: [{ ...makeArea(1, 12.3, 10.704, 1), fovWidth: null }],
		},
		{
			caseName: "幅がundefined",
			areas: [{ ...makeArea(1, 12.3, 10.704, 1), fovWidth: undefined }],
		},
		{
			caseName: "幅がNaN",
			areas: [{ ...makeArea(1, 12.3, 10.704, 1), fovWidth: Number.NaN }],
		},
		{
			caseName: "幅が負数",
			areas: [{ ...makeArea(1, 12.3, 10.704, 1), fovWidth: -1 }],
		},
		{
			caseName: "幅が0",
			areas: [{ ...makeArea(1, 12.3, 10.704, 1), fovWidth: 0 }],
		},
		{
			caseName: "高さがnull",
			areas: [{ ...makeArea(1, 12.3, 10.704, 1), fovHeight: null }],
		},
		{
			caseName: "高さがundefined",
			areas: [{ ...makeArea(1, 12.3, 10.704, 1), fovHeight: undefined }],
		},
		{
			caseName: "高さがNaN",
			areas: [{ ...makeArea(1, 12.3, 10.704, 1), fovHeight: Number.NaN }],
		},
		{
			caseName: "高さが0",
			areas: [{ ...makeArea(1, 12.3, 10.704, 1), fovHeight: 0 }],
		},
		{
			caseName: "高さが負数",
			areas: [{ ...makeArea(1, 12.3, 10.704, 1), fovHeight: -1 }],
		},
	])("$caseNameならスループットは空欄", async ({ areas }) => {
		setInputs();
		mockBaseRequests();
		getMpsSpy.mockResolvedValue(areas as ResultArea[]);

		const { result: hookResult } = renderHook(() => useInspectionInfo(), {
			wrapper,
		});
		await waitFor(() => expect(getMpsSpy).toHaveBeenCalled());
		expect(hookResult.current.values.throughput).toBe("");
	});

	test("複数Areaのうち1件でも無効ならスループット全体を空欄にする", async () => {
		setInputs();
		mockBaseRequests();
		getMpsSpy.mockResolvedValue([
			makeArea(1, 12.3, 10.704, 1740),
			makeArea(2, 12.3, 10.704, -1),
		]);

		const { result: hookResult } = renderHook(() => useInspectionInfo(), {
			wrapper,
		});
		await waitFor(() => expect(getMpsSpy).toHaveBeenCalled());
		expect(hookResult.current.values.throughput).toBe("");
	});

	test("計算結果がInfinityならスループットを空欄にする", async () => {
		setInputs();
		mockBaseRequests();
		getResultsSpy.mockResolvedValue({
			results: [{ ...result, processTime: 1 }],
		});
		getMpsSpy.mockResolvedValue([
			makeArea(1, Number.MAX_VALUE, Number.MAX_VALUE, 1),
		]);

		const { result: hookResult } = renderHook(() => useInspectionInfo(), {
			wrapper,
		});
		await waitFor(() => expect(getMpsSpy).toHaveBeenCalled());
		expect(hookResult.current.values.throughput).toBe("");
	});

	test("Area API失敗時はスループットを空欄にする", async () => {
		setInputs();
		mockBaseRequests();
		getMpsSpy.mockRejectedValueOnce(new Error("failed"));

		const { result: hookResult } = renderHook(() => useInspectionInfo(), {
			wrapper,
		});
		await waitFor(() => expect(getMpsSpy).toHaveBeenCalled());
		expect(hookResult.current.values.throughput).toBe("");
	});

	test("Result切替時に旧スループットを隠し、requestを中断する", async () => {
		setInputs();
		mockBaseRequests();
		getResultsSpy
			.mockResolvedValueOnce({
				results: [{ ...result, name: resultName, processTime: 635 }],
			})
			.mockResolvedValueOnce({
				results: [{ ...result, name: nextResultName, processTime: 1 }],
			});
		let resolveNextAreas:
			| ((areas: ResultArea[]) => void)
			| undefined;
		getMpsSpy
			.mockResolvedValueOnce([makeArea(1, 12.3, 10.704, 1740)])
			.mockImplementationOnce(
				() =>
					new Promise((resolve) => {
						resolveNextAreas = resolve;
					}),
			);

		const { result: hookResult, rerender } = renderHook(
			() => useInspectionInfo(),
			{ wrapper },
		);
		await waitFor(() =>
			expect(hookResult.current.values.throughput).toBe(
				"32,829.792 µm²/s",
			),
		);
		const oldSignal = getMpsSpy.mock.calls[0][1];

		setInputs(nextResultName);
		rerender();
		await waitFor(() => expect(getMpsSpy).toHaveBeenCalledTimes(2));
		expect(oldSignal.aborted).toBe(true);
		expect(hookResult.current.values.throughput).toBe("");

		await act(async () => {
			resolveNextAreas?.([makeArea(1, 1, 1, 1)]);
		});
		await waitFor(() =>
			expect(hookResult.current.values.throughput).toBe("91 µm²/s"),
		);
	});

	test("遅延した旧ResultのArea応答は新しいスループットを上書きしない", async () => {
		setInputs();
		mockBaseRequests();
		getResultsSpy
			.mockResolvedValueOnce({
				results: [{ ...result, name: resultName, processTime: 635 }],
			})
			.mockResolvedValueOnce({
				results: [{ ...result, name: nextResultName, processTime: 1 }],
			});
		let resolveOldAreas: ((areas: ResultArea[]) => void) | undefined;
		getMpsSpy
			.mockImplementationOnce(
				() =>
					new Promise((resolve) => {
						resolveOldAreas = resolve;
					}),
			)
			.mockResolvedValueOnce([makeArea(1, 1, 1, 1)]);

		const { result: hookResult, rerender } = renderHook(
			() => useInspectionInfo(),
			{ wrapper },
		);
		await waitFor(() => expect(getMpsSpy).toHaveBeenCalledTimes(1));
		const oldSignal = getMpsSpy.mock.calls[0][1];

		setInputs(nextResultName);
		mockBaseRequests(nextResultName);
		rerender();
		await waitFor(() =>
			expect(hookResult.current.values.throughput).toBe("91 µm²/s"),
		);
		expect(oldSignal.aborted).toBe(true);

		await act(async () => {
			resolveOldAreas?.([makeArea(1, 100, 100, 100)]);
		});
		expect(hookResult.current.values.throughput).toBe("91 µm²/s");
	});

	test.each([
		{ fovWidth: 0, fovHeight: 1200 },
		{ fovWidth: 1000, fovHeight: 0 },
	])("面積の寸法が0でも有効値として表示する ($fovWidth x $fovHeight)", async (dimensions) => {
		setInputs();
		mockBaseRequests();
		getMpsSpy.mockResolvedValue([
			{
				areaNo: 4,
				fovWidth: dimensions.fovWidth,
				fovHeight: dimensions.fovHeight,
				imageMfovCount: null,
			},
		]);

		const { result: hookResult } = renderHook(() => useInspectionInfo(), { wrapper });
		await waitFor(() =>
			expect(hookResult.current.values.inspectionArea).toBe("0"),
		);
	});

	test.each([
		{ path: "selectedFov", fov: selectedFov, defect: undefined, areaNo: 4 },
		{ path: "selectedDefect fallback", fov: null, defect: selectedDefect, areaNo: 7 },
	])("$pathでも浮動小数点誤差を表示しない", async ({ fov, defect, areaNo }) => {
		setInputs(resultName, fov, defect);
		mockBaseRequests();
		getMpsSpy.mockResolvedValue([
			makeArea(areaNo, 19.68, 6.69),
		]);
		getFovSpy.mockResolvedValue({ total: 1, fovs: [secondFov] });

		const { result: hookResult } = renderHook(() => useInspectionInfo(), { wrapper });
		await waitFor(() =>
			expect(hookResult.current.values.inspectionArea).toBe("131.6592"),
		);
		if (fov) expect(getFovSpy).not.toHaveBeenCalled();
		else expect(getFovSpy).toHaveBeenCalled();
	});

	test.each([
		{ fovWidth: 12, fovHeight: 15, expected: "180" },
		{ fovWidth: 1.2345, fovHeight: 1.2345, expected: "1.52399025" },
		{ fovWidth: Number.NaN, fovHeight: 15, expected: "" },
		{ fovWidth: Number.POSITIVE_INFINITY, fovHeight: 15, expected: "" },
	])(
		"面積を入力精度に合わせて表示する ($fovWidth x $fovHeight)",
		async ({ fovWidth, fovHeight, expected }) => {
			setInputs();
			mockBaseRequests();
			getMpsSpy.mockResolvedValue([makeArea(4, fovWidth, fovHeight)]);

			const { result: hookResult } = renderHook(() => useInspectionInfo(), {
				wrapper,
			});
			await waitFor(() =>
				expect(hookResult.current.values.inspectionArea).toBe(expected),
			);
		},
	);
});