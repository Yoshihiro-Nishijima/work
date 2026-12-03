import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import * as DatasetDataGrid from "~/features/ai-training/components/DatasetDataGrid";
import * as ModelDataGrid from "~/features/ai-training/components/ModelDataGrid";
import * as RecipeResultDataGrid from "~/features/ai-training/components/RecipeResultDataGrid";
import { ModelManager } from "~/features/ai-training/layouts/ModelManager";
import * as TrainingProgressMonitor from "~/features/progress-monitor/layouts/TrainingProgressMonitor";

// 子コンポーネントをスパイし、描画確認を容易にする
const recipeResultDataGridSpy = vi.spyOn(
	RecipeResultDataGrid,
	"RecipeResultDataGrid",
);
recipeResultDataGridSpy.mockReturnValue(<div>RecipeResultDataGrid</div>);
const datasetDataGridSpy = vi.spyOn(DatasetDataGrid, "DatasetDataGrid");
datasetDataGridSpy.mockReturnValue(<div>DatasetDataGrid</div>);
const modelDataGridSpy = vi.spyOn(ModelDataGrid, "ModelDataGrid");
modelDataGridSpy.mockReturnValue(<div>ModelDataGrid</div>);
const trainingProgressMonitorSpy = vi.spyOn(
	TrainingProgressMonitor,
	"TrainingProgressMonitor",
);
trainingProgressMonitorSpy.mockReturnValue(<div>TrainingProgressMonitor</div>);

// タブラベル: RECIPE RESULT, DATASET, MODEL, TRAINING PROGRESS

const getTab = (name: RegExp | string) =>
	screen.getByRole("tab", { name: typeof name === "string" ? name : name });

const expectSelected = (name: string) =>
	expect(getTab(name).getAttribute("aria-selected")).toBe("true");
const expectNotSelected = (name: string) =>
	expect(getTab(name).getAttribute("aria-selected")).toBe("false");

describe("ModelManager Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	afterAll(() => {
		cleanup();
		vi.restoreAllMocks();
	});

	test("初期表示: RECIPE RESULT タブ選択", () => {
		render(<ModelManager />);
		// タブ存在確認
		for (const label of [
			"RECIPE RESULT",
			"DATASET",
			"MODEL",
			"TRAINING PROGRESS",
		]) {
			expect(getTab(label)).not.toBeNull();
		}
		// 初期選択
		expectSelected("RECIPE RESULT");
		expectNotSelected("DATASET");
		expectNotSelected("MODEL");
		expectNotSelected("TRAINING PROGRESS");
		expect(recipeResultDataGridSpy).toBeCalled();
	});

	test("DATASET タブへ切替", async () => {
		render(<ModelManager />);
		const user = userEvent.setup();
		await user.click(getTab("DATASET"));
		expect(datasetDataGridSpy).toBeCalled();
		expectSelected("DATASET");
	});

	test("MODEL タブへ切替", async () => {
		render(<ModelManager />);
		const user = userEvent.setup();
		await user.click(getTab("MODEL"));
		expect(modelDataGridSpy).toBeCalled();
		expectSelected("MODEL");
	});

	test("TRAINING PROGRESS タブへ切替", async () => {
		render(<ModelManager />);
		const user = userEvent.setup();
		await user.click(getTab("TRAINING PROGRESS"));
		expect(trainingProgressMonitorSpy).toBeCalled();
		expectSelected("TRAINING PROGRESS");
	});
});
