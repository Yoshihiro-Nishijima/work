import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as useRecipeVisible from "~/features/misc/hooks/useRecipeVisible";
import { JobManager } from "~/features/misc/layouts/JobManager";
import * as useTrainingParamVisible from "~/features/training-param-setting/hooks/useTrainingParamVisible";

import * as JobManagerInfo from "~/features/job-manager-info";
import * as Recipe from "~/features/misc/layouts/Recipe";
import * as ProgressInfo from "~/features/progress-monitor/layouts/ProgressInfo";
import * as TrainableModelDetail from "~/features/training-param-setting/layouts/TrainableModelDetail";

// Allotment内で使用しているResize用モック定義 ---------------
let _instanceResize: ResizeObserver | null = null;
let _callbackResize: ResizeObserverCallback | null = null;
global.ResizeObserver = class mockResizeObjerver {
	constructor(callback: ResizeObserverCallback) {
		_instanceResize = this;
		_callbackResize = callback;
	}
	disconnect(): void {}
	observe(_target: Element, _options?: ResizeObserverOptions): void {}
	unobserve(_target: Element): void {}
};
// ---------------------------------------------------------

const ProgressMonitorSpy = vi.spyOn(ProgressInfo, "ProgressInfo");
ProgressMonitorSpy.mockReturnValue(<div>ProgressInfo</div>);

const JobManagerInfoSpy = vi.spyOn(JobManagerInfo, "JobManagerInfo");
JobManagerInfoSpy.mockReturnValue(<div>JobManagerInfo</div>);
const RecipeSpy = vi.spyOn(Recipe, "Recipe");
RecipeSpy.mockReturnValue(<div>Recipe</div>);
const TrainableModelDetailSpy = vi.spyOn(
	TrainableModelDetail,
	"TrainableModelDetail",
);
TrainableModelDetailSpy.mockReturnValue(<div>TrainableModelDetail</div>);

const useRecipeVisibleSpy = vi.spyOn(useRecipeVisible, "useRecipeVisible");
const useTrainingParamVisibleSpy = vi.spyOn(
	useTrainingParamVisible,
	"useTrainingParamVisible",
);

describe("JobManager Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("JobManager 描画確認(recipe/trainingParam(TrainableModelDetail)表示有り)", async () => {
		useRecipeVisibleSpy.mockReturnValue({
			recipeVisible: true,
			setRecipeVisible: vi.fn(),
		});
		useTrainingParamVisibleSpy.mockReturnValue({
			trainingParamVisible: true,
			setTrainingParamVisible: vi.fn(),
		});
		render(<JobManager />);

		expect(screen.queryByText("ProgressInfo")).not.toBeNull();
		expect(screen.queryByText("JobManagerInfo")).not.toBeNull();
		expect(screen.queryByText("Recipe")).not.toBeNull();
		expect(screen.queryByText("TrainableModelDetail")).not.toBeNull();
	});
	test("JobManager 描画確認(recipe表示無し)", async () => {
		useRecipeVisibleSpy.mockReturnValue({
			recipeVisible: false,
			setRecipeVisible: vi.fn(),
		});
		useTrainingParamVisibleSpy.mockReturnValue({
			trainingParamVisible: true,
			setTrainingParamVisible: vi.fn(),
		});

		render(<JobManager />);

		expect(screen.queryByText("ProgressInfo")).not.toBeNull();
		expect(screen.queryByText("JobManagerInfo")).not.toBeNull();
		expect(screen.queryByText("Recipe")).toBeNull();
		expect(screen.queryByText("TrainableModelDetail")).not.toBeNull();
	});
	test("JobManager 描画確認(trainingParam表示無し)", async () => {
		useRecipeVisibleSpy.mockReturnValue({
			recipeVisible: true,
			setRecipeVisible: vi.fn(),
		});
		useTrainingParamVisibleSpy.mockReturnValue({
			trainingParamVisible: false,
			setTrainingParamVisible: vi.fn(),
		});
		render(<JobManager />);

		expect(screen.queryByText("ProgressInfo")).not.toBeNull();
		expect(screen.queryByText("JobManagerInfo")).not.toBeNull();
		expect(screen.queryByText("Recipe")).not.toBeNull();
		expect(screen.queryByText("TrainableModelDetail")).toBeNull();
	});
	test("JobManager 描画確認(recipe/TrainableModelDetail表示無し)", async () => {
		useRecipeVisibleSpy.mockReturnValue({
			recipeVisible: false,
			setRecipeVisible: vi.fn(),
		});
		useTrainingParamVisibleSpy.mockReturnValue({
			trainingParamVisible: false,
			setTrainingParamVisible: vi.fn(),
		});
		render(<JobManager />);

		expect(screen.queryByText("ProgressInfo")).not.toBeNull();
		expect(screen.queryByText("JobManagerInfo")).not.toBeNull();
		expect(screen.queryByText("Recipe")).toBeNull();
		expect(screen.queryByText("TrainableModelDetail")).toBeNull();
	});
});
