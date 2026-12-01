import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import * as ProgressBar from "~/components/elements/ProgressBar";
import { TrainingProgressDataGrid } from "~/features/progress-monitor/components/TrainingProgressDataGrid";
import * as useCancelTrainingProgressInfo from "~/features/progress-monitor/hooks/useCancelTrainingProgressInfo";
import * as useTrainingProgressGridState from "~/features/progress-monitor/hooks/useTrainingProgressGridState";
import * as useTrainingProgressInfo from "~/features/progress-monitor/hooks/useTrainingProgressInfo";
import { splitProgressInfo } from "~/features/progress-monitor/hooks/useTrainingProgressInfo";
import type { TrainingProgressInfo } from "~/features/progress-monitor/types";
import * as useDataGridColumnOrderModule from "~/lib/useDataGridColumnOrder";

describe("TrainingProgressDataGrid Render確認 ", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});
	const useCancelTrainingProgressInfoSpy = vi.spyOn(
		useCancelTrainingProgressInfo,
		"useCancelTrainingProgressInfo",
	);
	const useTrainingProgressInfoSpy = vi.spyOn(
		useTrainingProgressInfo,
		"useTrainingProgressInfo",
	);
	const useTrainingProgressGridStateSpy = vi.spyOn(
		useTrainingProgressGridState,
		"useTrainingProgressGridState",
	);
	const useDataGridColumnOrderSpy = vi.spyOn(
		useDataGridColumnOrderModule,
		"useDataGridColumnOrder",
	);
	useTrainingProgressGridStateSpy.mockReturnValue({
		columnVisibilityModel: {},
		setColumnVisibilityModel: vi.fn(),
		sort: [],
		setSort: vi.fn(),
	});
	const progressBarSpy = vi.spyOn(ProgressBar, "ProgressBar");
	progressBarSpy.mockReturnValue(<div>ProgressBar</div>);

	test("useDataGridColumnOrder が正しいパラメータで呼ばれること", () => {
		// Arrange: モックの準備
		useCancelTrainingProgressInfoSpy.mockReturnValue({
			cancellingTrainingIds: [],
			doCancel: vi.fn(),
		});
		useTrainingProgressInfoSpy.mockReturnValue({
			trainingProgressInfos: [],
			setSort: vi.fn(),
			isQueuing: vi.fn(),
		});

		// Act: コンポーネントをレンダリング
		render(<TrainingProgressDataGrid />);

		// Assert: useDataGridColumnOrder が正しく呼ばれていることを確認
		expect(useDataGridColumnOrderSpy).toHaveBeenCalledWith(
			expect.any(Array),
			"trainingProgressDataGrid",
		);
	});

	test("TrainingProgressDataGrid 0件", async () => {
		const cancellingTrainingIds: number[] = [];
		const doCancel = vi.fn();

		useCancelTrainingProgressInfoSpy.mockReturnValue({
			cancellingTrainingIds,
			doCancel,
		});

		const trainingProgressInfos: TrainingProgressInfo[] = [];
		const setSort = vi.fn();
		useTrainingProgressInfoSpy.mockReturnValue({
			trainingProgressInfos,
			setSort,
			isQueuing: vi.fn(),
		});

		render(<TrainingProgressDataGrid />);

		// データがないことを確認
		expect(screen.queryByText("Queued")).toBeNull();
	});

	test("TrainingProgressDataGrid 1件", async () => {
		const cancellingTrainingIds: number[] = [];
		const doCancel = vi.fn();

		useCancelTrainingProgressInfoSpy.mockReturnValue({
			cancellingTrainingIds,
			doCancel,
		});

		const testData: TrainingProgressInfo[] = [
			{
				idx: 0,
				id: 1,
				status: "Queued",
				processState: "",
				submitDate: 1669275168,
				executionDate: 1669275168,
				jobType: "Create Model",
				modelName: "TestHDL",
				progress: 10,
				finishProspectDate: 1669275168,
			},
		];

		const trainingProgressInfos: TrainingProgressInfo[] = testData.flatMap(
			(val: TrainingProgressInfo, idx: number) =>
				splitProgressInfo(val, idx * 2),
		);
		const setSort = vi.fn();
		useTrainingProgressInfoSpy.mockReturnValue({
			trainingProgressInfos,
			setSort,
			isQueuing: vi.fn(),
		});

		render(<TrainingProgressDataGrid />);

		// データがあることを確認
		expect(screen.queryByText("Queued")).not.toBeNull();
		// データがないことを確認
		expect(screen.queryByText("Running")).toBeNull();
	});

	test("TrainingProgressDataGrid スナップショット 2件", async () => {
		const cancellingTrainingIds: number[] = [];
		const doCancel = vi.fn();

		useCancelTrainingProgressInfoSpy.mockReturnValue({
			cancellingTrainingIds,
			doCancel,
		});

		const testData: TrainingProgressInfo[] = [
			{
				idx: 0,
				id: 1,
				status: "Queued",
				processState: "",
				submitDate: 1669275168,
				executionDate: 1669275168,
				jobType: "Create Model",
				modelName: "TestHDL",
				progress: 10,
				finishProspectDate: 1669275168,
			},
			{
				idx: 1,
				id: 2,
				status: "Running",
				processState: "Learning",
				submitDate: 1669275168,
				executionDate: 1669275168,
				jobType: "Create Model",
				modelName: "TestHDL",
				progress: 20,
				finishProspectDate: 1669275168,
			},
		];

		const trainingProgressInfos: TrainingProgressInfo[] = testData.flatMap(
			(val: TrainingProgressInfo, idx: number) =>
				splitProgressInfo(val, idx * 2),
		);
		const setSort = vi.fn();
		useTrainingProgressInfoSpy.mockReturnValue({
			trainingProgressInfos,
			setSort,
			isQueuing: vi.fn(),
		});

		render(<TrainingProgressDataGrid />);

		// データがあることを確認
		expect(screen.queryByText("Queued")).not.toBeNull();
		// データがないことを確認
		expect(screen.queryByText("Running")).not.toBeNull();
	});

	test("TrainingProgressDataGrid 行右クリック-Cancel", async () => {
		const cancellingTrainingIds: number[] = [];
		const doCancel = vi.fn();

		useCancelTrainingProgressInfoSpy.mockReturnValue({
			cancellingTrainingIds,

			doCancel,
		});

		const testData: TrainingProgressInfo[] = [
			{
				idx: 0,
				id: 1,
				status: "Queued",
				processState: "",
				submitDate: 1669275168,
				executionDate: 1669275168,
				jobType: "Create Model",
				modelName: "TestHDL",
				progress: 10,
				finishProspectDate: 1669275168,
			},
			{
				idx: 1,
				id: 2,
				status: "Running",
				processState: "Learning",
				submitDate: 1669275168,
				executionDate: 1669275168,
				jobType: "Create Model",
				modelName: "TestHDL",
				progress: 20,
				finishProspectDate: 1669275168,
			},
		];

		const trainingProgressInfos: TrainingProgressInfo[] = testData.flatMap(
			(val: TrainingProgressInfo, idx: number) =>
				splitProgressInfo(val, idx * 2),
		);

		const setSort = vi.fn();
		useTrainingProgressInfoSpy.mockReturnValue({
			trainingProgressInfos,
			setSort,
			isQueuing: vi.fn(),
		});

		render(<TrainingProgressDataGrid />);
		const dataRow = screen
			.getByText("Running")
			.closest("[data-rowindex]") as HTMLElement;
		fireEvent.contextMenu(dataRow);
		const cancelItem = await screen.findByText("Cancel");
		fireEvent.click(cancelItem);

		// doCancelが呼ばれていることを確認
		expect(doCancel).toBeCalledWith(2);
	});

	test("TrainingProgressDataGrid キャンセル中", async () => {
		const cancellingTrainingIds: number[] = [1];
		const doCancel = vi.fn();

		useCancelTrainingProgressInfoSpy.mockReturnValue({
			cancellingTrainingIds,
			doCancel,
		});

		const testData: TrainingProgressInfo[] = [
			{
				idx: 0,
				id: 1,
				status: "Queued(Cancelling)",
				processState: "",
				submitDate: 1669275168,
				executionDate: 1669275168,
				jobType: "Create Model",
				modelName: "TestHDL",
				progress: 10,
				finishProspectDate: 1669275168,
			},
			{
				idx: 1,
				id: 2,
				status: "Running",
				processState: "Learning",
				submitDate: 1669275168,
				executionDate: 1669275168,
				jobType: "Create Model",
				modelName: "TestHDL",
				progress: 20,
				finishProspectDate: 1669275168,
			},
		];

		const trainingProgressInfos: TrainingProgressInfo[] = testData.flatMap(
			(val: TrainingProgressInfo, idx: number) =>
				splitProgressInfo(val, idx * 2),
		);
		const setSort = vi.fn();
		useTrainingProgressInfoSpy.mockReturnValue({
			trainingProgressInfos,
			setSort,
			isQueuing: vi.fn(),
		});

		render(<TrainingProgressDataGrid />);
		// データがあることを確認
		expect(screen.queryByText("Queued(Cancelling)")).not.toBeNull();
		// データがないことを確認
		expect(screen.queryByText("Queued")).toBeNull();
	});
});
