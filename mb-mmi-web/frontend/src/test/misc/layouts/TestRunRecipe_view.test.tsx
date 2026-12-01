import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as useRecipeModeParam from "~/features/recipe/hooks";
import * as useTestRunState from "~/features/recipe/hooks";
import * as useSelectedAreaNo from "~/features/recipe/hooks/useAreaNos";
import * as useRecipeCommonParam from "~/features/recipe/hooks/useRecipeCommonParam";

const TabsMock = vi.fn();

vi.mock("~/components/layouts", () => ({
	Tabs: (props: {
		labels: string[];
		panels: JSX.Element[];
	}) => {
		TabsMock(props);
		return <div data-testid="tabs-mock">Tabs</div>;
	},
}));

import { TestRunRecipe } from "~/features/misc/layouts/TestRunRecipe";
import * as RecipeCommonParameter from "~/features/recipe";
import * as RecipeModule from "~/features/recipe/layouts";
import {
	DefaultUploadParam,
	type DesignType,
	type JobType,
	type RecipeBase,
} from "~/features/recipe/types";
import fovinfo from "~/mocks/fovinfo.json";

// Allotment内で使用しているResize用モック定義 ---------------
let _instanceResize: ResizeObserver | null = null;
let _callbackResize: ResizeObserverCallback | null = null;
global.ResizeObserver = class mockResizeObserver {
	constructor(callback: ResizeObserverCallback) {
		_instanceResize = this;
		_callbackResize = callback;
	}
	disconnect(): void {}
	observe(_target: Element, _options?: ResizeObserverOptions): void {}
	unobserve(_target: Element): void {}
};
// ---------------------------------------------------------

const useRecipeCommonParamsSpy = vi.spyOn(
	useRecipeCommonParam,
	"useRecipeCommonParams",
);
const setSelectedAreaNo = vi.fn();
const useSelectedAreaNoSpy = vi.spyOn(useSelectedAreaNo, "useSelectedAreaNo");
useSelectedAreaNoSpy.mockReturnValue({
	selectedAreaNo: 0,
	setSelectedAreaNo,
});
const useTestRunStateSpy = vi.spyOn(useTestRunState, "useTestRunState");

const modeBase: RecipeBase = {
	fileID: "",
	version: 0,
	revision: 0,
	comment: "",
};
const editAreaNos: number[] = [];
const resetEditAreaNos = vi.fn();
const setRecipeModeParam = vi.fn();
const useRecipeModeParamSpy = vi.spyOn(
	useRecipeModeParam,
	"useRecipeModeParam",
);
useRecipeModeParamSpy.mockReturnValue({
	modeBase,
	editAreaNos,
	resetEditAreaNos,
	setRecipeModeParam,
});

const defaultRecipeCommonParams = {
	commonBase: {
		fileID: "",
		version: 0,
		revision: 0,
		comment: "",
	} satisfies RecipeBase,
	jobType: "Matching" as JobType,
	numDefects: 100,
	designType: "Imported" as DesignType,
	comment: "",
	jobName: "",
	enableDesignType: true,
	enableImported: true,
	modeTabIdxes: [],
	enableLayerID: true,
	enableCorrectionMag: true,
	setJobType: vi.fn(),
	setNumDefects: vi.fn(),
	setComment: vi.fn(),
	setDesignType: vi.fn(),
	outputDesignBasedDefectCoords: false,
	setOutputDesignBasedDefectCoords: vi.fn(),
	uploadParam0: DefaultUploadParam(),
	uploadParam1: DefaultUploadParam(),
	setUploadParam0: vi.fn(),
	setUploadParam1: vi.fn(),
};

const RecipeCommonParameterSpy = vi.spyOn(
	RecipeCommonParameter,
	"RecipeCommonParameter",
);
RecipeCommonParameterSpy.mockReturnValue(<div>RecipeCommonParameter</div>);
const ReTestRunSpy = vi.spyOn(RecipeModule, "ReTestRun");
ReTestRunSpy.mockReturnValue(<div>ReTestRun</div>);

const testRunId = "1";

describe("TestRunRecipe", () => {
	afterEach(() => {
		cleanup();
		useRecipeCommonParamsSpy.mockReset();
		useTestRunStateSpy.mockReset();
		vi.clearAllMocks();
	});

	test("modeTabIdxesが[0]の場合", () => {
		useRecipeCommonParamsSpy.mockReturnValue({
			...defaultRecipeCommonParams,
			modeTabIdxes: [0],
		});
		useTestRunStateSpy.mockReturnValue({
			sFov: { ...fovinfo[0], areaNo: 1 },
			testRunId,
		});

		render(<TestRunRecipe />);

		expect(setRecipeModeParam).toBeCalled();

		// Assert: CorrectionParamが呼ばれること
		const callArgs = TabsMock.mock.calls[TabsMock.mock.calls.length - 1][0];
		expect(callArgs.labels).toEqual(["CORRECTION"]);
		expect(callArgs.panels[0].type.name).toBe("CorrectionParam");
		expect(callArgs.panels[0].key).toBe("0");

		expect(RecipeCommonParameterSpy).toBeCalledWith({ isTestRun: true }, {});
		expect(ReTestRunSpy).toBeCalled();
	});

	test("modeTabIdxesが[1]の場合", () => {
		useRecipeCommonParamsSpy.mockReturnValue({
			...defaultRecipeCommonParams,
			modeTabIdxes: [1],
		});
		useTestRunStateSpy.mockReturnValue({
			sFov: { ...fovinfo[0], areaNo: 1 },
			testRunId,
		});

		render(<TestRunRecipe />);

		expect(setRecipeModeParam).toBeCalled();

		// Assert: MatchingParamが呼ばれること
		const callArgs1 = TabsMock.mock.calls[TabsMock.mock.calls.length - 1][0];
		expect(callArgs1.labels).toEqual(["MATCHING"]);
		expect(callArgs1.panels[0].type.name).toBe("MatchingParam");
		expect(callArgs1.panels[0].key).toBe("1");

		expect(RecipeCommonParameterSpy).toBeCalledWith({ isTestRun: true }, {});
		expect(ReTestRunSpy).toBeCalled();
	});

	test("modeTabIdxesが[2]の場合", () => {
		useRecipeCommonParamsSpy.mockReturnValue({
			...defaultRecipeCommonParams,
			modeTabIdxes: [2],
		});
		useTestRunStateSpy.mockReturnValue({
			sFov: { ...fovinfo[0], areaNo: 1 },
			testRunId,
		});

		render(<TestRunRecipe />);

		expect(setRecipeModeParam).toBeCalled();

		// Assert: InspectionParamが呼ばれること
		const callArgs2 = TabsMock.mock.calls[TabsMock.mock.calls.length - 1][0];
		expect(callArgs2.labels).toEqual(["INSPECTION"]);
		expect(callArgs2.panels[0].type.name).toBe("InspectionParam");
		expect(callArgs2.panels[0].key).toBe("2");
		expect(callArgs2.panels[0].props.isDetectionModelReadonly).toBe(true);

		expect(RecipeCommonParameterSpy).toBeCalledWith({ isTestRun: true }, {});
		expect(ReTestRunSpy).toBeCalled();
	});

	test("modeTabIdxesが[3]の場合", () => {
		useRecipeCommonParamsSpy.mockReturnValue({
			...defaultRecipeCommonParams,
			modeTabIdxes: [3],
		});
		useTestRunStateSpy.mockReturnValue({
			sFov: { ...fovinfo[0], areaNo: 1 },
			testRunId,
		});

		render(<TestRunRecipe />);

		expect(setRecipeModeParam).toBeCalled();

		// Assert: ADCParamが呼ばれること
		const callArgs3 = TabsMock.mock.calls[TabsMock.mock.calls.length - 1][0];
		expect(callArgs3.labels).toEqual(["ADC"]);
		expect(callArgs3.panels[0].type.name).toBe("ADCParam");
		expect(callArgs3.panels[0].key).toBe("3");
		expect(callArgs3.panels[0].props.isModelReadonly).toBe(true);

		expect(RecipeCommonParameterSpy).toBeCalledWith({ isTestRun: true }, {});
		expect(ReTestRunSpy).toBeCalled();
	});

	test("modeTabIdxesが複数([0, 1])の場合", () => {
		// Arrange: JobTypeがMatchingのとき、modeTabIdxesは[0, 1]
		useRecipeCommonParamsSpy.mockReturnValue({
			...defaultRecipeCommonParams,
			modeTabIdxes: [0, 1],
		});
		useTestRunStateSpy.mockReturnValue({
			sFov: { ...fovinfo[0], areaNo: 1 },
			testRunId,
		});

		// Act
		render(<TestRunRecipe />);

		expect(setRecipeModeParam).toBeCalled();

		// Assert: CorrectionタブとMatchingタブが表示されること
		const callArgs = TabsMock.mock.calls[TabsMock.mock.calls.length - 1][0];
		expect(callArgs.labels).toEqual(["CORRECTION", "MATCHING"]);
		expect(callArgs.panels[0].type.name).toBe("CorrectionParam");
		expect(callArgs.panels[0].key).toBe("0");
		expect(callArgs.panels[1].type.name).toBe("MatchingParam");
		expect(callArgs.panels[1].key).toBe("1");
	});

	test("modeTabIdxesが複数([0, 1, 2, 3])の場合", () => {
		// Arrange: JobTypeがMatching,Camera以外のとき、modeTabIdxesは[0, 1, 2, 3]
		useRecipeCommonParamsSpy.mockReturnValue({
			...defaultRecipeCommonParams,
			modeTabIdxes: [0, 1, 2, 3],
		});
		useTestRunStateSpy.mockReturnValue({
			sFov: { ...fovinfo[0], areaNo: 1 },
			testRunId,
		});

		// Act
		render(<TestRunRecipe />);

		expect(setRecipeModeParam).toBeCalled();

		// Assert: 全てのタブが表示されること
		const callArgs = TabsMock.mock.calls[TabsMock.mock.calls.length - 1][0];
		expect(callArgs.labels).toEqual(["CORRECTION", "MATCHING", "INSPECTION", "ADC"]);
		expect(callArgs.panels[0].type.name).toBe("CorrectionParam");
		expect(callArgs.panels[0].key).toBe("0");
		expect(callArgs.panels[1].type.name).toBe("MatchingParam");
		expect(callArgs.panels[1].key).toBe("1");
		expect(callArgs.panels[2].type.name).toBe("InspectionParam");
		expect(callArgs.panels[2].key).toBe("2");
		expect(callArgs.panels[3].type.name).toBe("ADCParam");
		expect(callArgs.panels[3].key).toBe("3");
	});

	test("modeTabIdxesが空の場合", () => {
		// Arrange: JobTypeがCameraのとき、modeTabIdxesは空
		useRecipeCommonParamsSpy.mockReturnValue({
			...defaultRecipeCommonParams,
			modeTabIdxes: [],
		});
		useTestRunStateSpy.mockReturnValue({
			sFov: { ...fovinfo[0], areaNo: 1 },
			testRunId,
		});

		// Act
		render(<TestRunRecipe />);

		expect(setRecipeModeParam).toBeCalled();

		// Assert: タブが表示されないこと
		const callArgs = TabsMock.mock.calls[TabsMock.mock.calls.length - 1][0];
		expect(callArgs.labels).toEqual([]);
	});

	test("sFovがundefinedでない場合", () => {
		useRecipeCommonParamsSpy.mockReturnValue({
			...defaultRecipeCommonParams,
			modeTabIdxes: [3],
		});
		const testAreaNo = 3;
		useTestRunStateSpy.mockReturnValue({
			sFov: { ...fovinfo[0], areaNo: testAreaNo },
			testRunId,
		});

		render(<TestRunRecipe />);

		expect(setSelectedAreaNo).toBeCalledWith(testAreaNo);
	});

	test("sFovがundefinedの場合", () => {
		useRecipeCommonParamsSpy.mockReturnValue({
			...defaultRecipeCommonParams,
			modeTabIdxes: [3],
		});
		useTestRunStateSpy.mockReturnValue({
			sFov: undefined,
			testRunId,
		});

		render(<TestRunRecipe />);

		// Assert: setSelectedAreaNo は呼ばれない
		expect(setSelectedAreaNo).not.toBeCalled();
	});
});
