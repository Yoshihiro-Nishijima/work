import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { Provider } from "jotai";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import type { StyledTableInfo } from "~/components/elements";
import type { ErrorMessage } from "~/components/types/ErrorMessageType";
import type { DefectRecord } from "~/features/defect-list/types";
import * as useDefect from "~/features/info-and-defect/hooks/useDefect";
import * as useTestRunDefectInfo from "~/features/info-and-defect/hooks/useDefectInfo";
import * as useResultName from "~/features/misc/hooks/useResultName";
import * as postReTestRun from "~/features/recipe/api/postReTestRun";
import type { UseTestRunState } from "~/features/recipe/hooks";
import * as useCustomParam from "~/features/recipe/hooks/useCustomParam";
import type { UseCustomParam } from "~/features/recipe/hooks/useCustomParam";
import { useReTestRun } from "~/features/recipe/hooks/useReTestRun";
import * as useTestRunState from "~/features/recipe/hooks/useTestRunState";

const resultName = "20221116_153000_yamasaki_Unique001_matching";
const toolData = "20221116_153000_yamasaki_Unique001_matching";
const setResultName = vi.fn();

const testRunIdData: UseTestRunState = {
	testRunId: "3",
	sFov: undefined,
};

const datalist: DefectRecord[] = [
	{
		defectId: 1,
		topLeftX: 1,
		topLeftY: 1,
		bottomRightX: 1,
		bottomRightY: 1,
		abnormality: 1,
		defectClass: 0,
		gray: 100,
		grayDiff: 1,
		width: 1,
		height: 1,
		layers: [1, 2],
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
	},
];
const defectInfoTable: StyledTableInfo[] = [];
const total: number = 1;
const defectList: DefectRecord[] = datalist;
const selectedDefect: DefectRecord | undefined = undefined;
const setSelectedDefect = vi.fn();
const updateTestRunDefect = vi.fn();
const updateTestRunDefectInfoTable = vi.fn();
const setDefect = vi.fn();
const filteredDefects: DefectRecord[] = [];
const setFilteredDefects = vi.fn();

const customParams: UseCustomParam = {
	category: "H-Line",
	tone: "Clear",
	sizeX: 1,
	sizeY: 2,
	pitchX: 3,
	pitchY: 4,
	shiftX: 5,
	shiftY: 6,
	enableLayoutX: true,
	enableLayoutY: true,
	setCategory: vi.fn(),
	setTone: vi.fn(),
	setSizeX: vi.fn(),
	setSizeY: vi.fn(),
	setPitchX: vi.fn(),
	setPitchY: vi.fn(),
	setShiftX: vi.fn(),
	setShiftY: vi.fn(),
	customDesign: {
		designType: "Custom",
		manualLayout: {
			tone: "Clear",
			category: "H-Line",
			sizeX: 1,
			sizeY: 2,
			pitchX: 3,
			pitchY: 4,
			shiftX: 5,
			shiftY: 6,
		},
	},
};

const ReTestRunIdError: ErrorMessage =
	// TODO エラー仕様未決定
	[
		{
			loc: [],
			msg: "id not found.",
			type: "",
		},
	];

const retestrunError: ErrorMessage = [
	{
		loc: ["test"],
		msg: "Re-TestRun Fail.",
		type: "test",
	},
];

afterEach(() => {
	cleanup();
	vi.clearAllMocks();
});
afterAll(() => {
	vi.restoreAllMocks();
});

describe("useReTestRun", () => {
	test("各stateの初期値の確認", () => {
		const { result } = renderHook(() => useReTestRun(), {
			wrapper: Provider,
		});
		expect(result.current.isTestRunning).toBe(false);
		expect(result.current.isSuccess).toBe(false);
		expect(result.current.errorMessage).toBe(undefined);
		expect(result.current.testRunProcessedCount).toBe(0);
	});

	describe("doReTestRunの確認", () => {
		const useDefectSpy = vi.spyOn(useDefect, "useDefect");
		useDefectSpy.mockReturnValue({
			total,
			defectList,
			selectedDefect,
			setSelectedDefect,
			filteredDefects,
			setFilteredDefects,
			updateTestRunDefect,
			setDefect,
		});
		const useTestRunDefectInfoSpy = vi.spyOn(
			useTestRunDefectInfo,
			"useTestRunDefectInfo",
		);
		useTestRunDefectInfoSpy.mockReturnValue({
			defectInfoTable,
			updateTestRunDefectInfoTable,
		});

		const useRsultNameSpy = vi.spyOn(useResultName, "useResultName");
		useRsultNameSpy.mockReturnValue({ resultName, toolData, setResultName });

		const useCustomParamSpy = vi.spyOn(useCustomParam, "useCustomParam");
		useCustomParamSpy.mockReturnValue(customParams);

		const useTestRunStateSpy = vi.spyOn(useTestRunState, "useTestRunState");
		useTestRunStateSpy.mockReturnValue(testRunIdData);

		test("postReTestRun 正常終了の場合", async () => {
			const { result } = renderHook(
				() => {
					const {
						testRunProcessedCount,
						isTestRunning,
						isSuccess,
						errorMessage,
						doReTestRun,
					} = useReTestRun();

					return {
						testRunProcessedCount,
						isTestRunning,
						isSuccess,
						errorMessage,
						doReTestRun,
					};
				},
				{
					wrapper: Provider,
				},
			);
			const postReTestRunSpy = vi.spyOn(postReTestRun, "postReTestRun");
			postReTestRunSpy.mockResolvedValue(undefined);
			expect(result.current.isTestRunning).toBe(false);
			expect(result.current.isSuccess).toBe(false);
			expect(result.current.errorMessage).toBe(undefined);

			result.current.doReTestRun();
			await waitFor(() => {
				expect(postReTestRunSpy).toHaveBeenCalled();
				expect(result.current.isTestRunning).toBe(false);
				expect(result.current.isSuccess).toBe(true);
				expect(result.current.errorMessage).toBe(undefined);
				expect(result.current.testRunProcessedCount).toBe(1);
				expect(updateTestRunDefect).toHaveBeenCalled();
				expect(updateTestRunDefectInfoTable).toHaveBeenCalled();
			});
			// ２回目はTestRunIdを取得しない
			result.current.doReTestRun();
			await waitFor(() => {
				expect(postReTestRunSpy).toHaveBeenCalled();
				expect(result.current.testRunProcessedCount).toBe(2);
			});
			postReTestRunSpy.mockRestore();
		});
		test("postReTestRun IDが空の場合", async () => {
			const testRunIdData: UseTestRunState = {
				testRunId: "",
				sFov: undefined,
			};
			useTestRunStateSpy.mockReturnValue(testRunIdData);
			const { result } = renderHook(
				() => {
					const {
						testRunProcessedCount,
						isTestRunning,
						isSuccess,
						errorMessage,
						doReTestRun,
					} = useReTestRun();
					return {
						testRunProcessedCount,
						isTestRunning,
						isSuccess,
						errorMessage,
						doReTestRun,
					};
				},
				{
					wrapper: Provider,
				},
			);
			expect(result.current.isTestRunning).toBe(false);
			expect(result.current.isSuccess).toBe(false);
			expect(result.current.errorMessage).toBe(undefined);

			result.current.doReTestRun();
			await waitFor(() => {
				expect(result.current.isTestRunning).toBe(true);
				expect(result.current.isSuccess).toBe(false);
				expect(result.current.errorMessage).toStrictEqual(ReTestRunIdError);
				expect(result.current.testRunProcessedCount).toBe(0);
				expect(updateTestRunDefect).not.toHaveBeenCalled();
				expect(updateTestRunDefectInfoTable).not.toHaveBeenCalled();
			});
		});
		test("postReTestRun postエラーの場合", async () => {
			useTestRunStateSpy.mockReturnValue(testRunIdData);

			const postReTestRunSpy = vi.spyOn(postReTestRun, "postReTestRun");
			postReTestRunSpy.mockRejectedValue({
				response: { json: async () => retestrunError },
			});

			const { result } = renderHook(
				() => {
					const {
						testRunProcessedCount,
						isTestRunning,
						isSuccess,
						errorMessage,
						doReTestRun,
					} = useReTestRun();
					return {
						testRunProcessedCount,
						isTestRunning,
						isSuccess,
						errorMessage,
						doReTestRun,
					};
				},
				{
					wrapper: Provider,
				},
			);
			expect(result.current.isTestRunning).toBe(false);
			expect(result.current.isSuccess).toBe(false);
			expect(result.current.errorMessage).toBe(undefined);

			result.current.doReTestRun();
			await waitFor(() => {
				expect(result.current.isTestRunning).toBe(false);
				expect(result.current.isSuccess).toBe(false);
				expect(result.current.errorMessage).toStrictEqual(retestrunError);
				expect(result.current.testRunProcessedCount).toBe(0);
				expect(updateTestRunDefect).not.toHaveBeenCalled();
				expect(updateTestRunDefectInfoTable).not.toHaveBeenCalled();
			});
		});
	});
});
