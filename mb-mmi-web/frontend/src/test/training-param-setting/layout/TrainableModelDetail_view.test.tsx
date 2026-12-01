import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as useModelDataGridTabIdx from "~/features/job-manager-info/hooks/useModelDataGridTabIdx";
import * as useModelData from "~/features/training-param-setting/hooks/useModelData";

// ------------------------------------------------------------------
// モック関数定義 (vi.mock内で参照するため、先に宣言)
// ------------------------------------------------------------------
const TitleBarMock = vi.fn();
const TrainingDataMock = vi.fn();
const ModelNameSettingMock = vi.fn();
const ReExecuteTrainingButtonMock = vi.fn();
const TrainingParametersD2DMock = vi.fn();
const TrainingParametersD2DBMock = vi.fn();
const AllotmentMock = vi.fn();
const AllotmentPaneMock = vi.fn();

// ------------------------------------------------------------------
// vi.mock() 各種コンポーネントモック
// ------------------------------------------------------------------
vi.mock("~/components/elements/TitleBar", () => ({
	TitleBar: (props: {
		title: string;
		sx?: Record<string, unknown>;
		enableShadow?: boolean;
	}) => {
		TitleBarMock(props);
		return <div data-testid="title-bar-mock">{props.title}</div>;
	},
}));

vi.mock("~/features/training-param-setting/layouts/TrainingData", () => ({
	TrainingData: (props: { dataList: unknown[] }) => {
		TrainingDataMock(props);
		return <div data-testid="training-data-mock">TrainingData</div>;
	},
}));

vi.mock("~/features/training-mode/components/ModelNameSetting", () => ({
	ModelNameSetting: () => {
		ModelNameSettingMock();
		return <div data-testid="model-name-setting-mock">ModelNameSetting</div>;
	},
}));

vi.mock(
	"~/features/training-param-setting/components/ReExecuteTrainingButton",
	() => ({
		ReExecuteTrainingButton: (props: { isBaseModelUsing?: boolean }) => {
			ReExecuteTrainingButtonMock(props);
			return <div data-testid="reexecute-btn-mock">ReExecuteButton</div>;
		},
	}),
);

vi.mock(
	"~/features/training-param-setting/components/TrainingParametersD2D",
	() => ({
		TrainingParametersD2D: (props: { isBaseModelUsing?: boolean }) => {
			TrainingParametersD2DMock(props);
			return <div data-testid="params-d2d-mock">D2D</div>;
		},
	}),
);

vi.mock(
	"~/features/training-param-setting/components/TrainingParametersD2DB",
	() => ({
		TrainingParametersD2DB: () => {
			TrainingParametersD2DBMock();
			return <div data-testid="params-d2db-mock">D2DB</div>;
		},
	}),
);

// Allotment のモック (vi.fn()を使ってホイスト問題を回避)
vi.mock("allotment", () => {
	const AllotmentComponent = (props: {
		vertical?: boolean;
		children?: React.ReactNode;
	}) => {
		AllotmentMock(props);
		return <div data-testid="allotment-mock">{props.children}</div>;
	};
	AllotmentComponent.Pane = (props: {
		minSize?: number;
		maxSize?: number;
		children?: React.ReactNode;
	}) => {
		AllotmentPaneMock(props);
		return <div data-testid="allotment-pane-mock">{props.children}</div>;
	};
	return { Allotment: AllotmentComponent };
});

// 対象コンポーネント import
import { TrainableModelDetail } from "~/features/training-param-setting/layouts/TrainableModelDetail";

// ------------------------------------------------------------------
// Hook mocks
// ------------------------------------------------------------------
const useModelDataSpy = vi.spyOn(useModelData, "useModelData");
useModelDataSpy.mockReturnValue({
	modelDetailList: [
		{ item: "detail1", value: "value1" },
		{ item: "detail2", value: 2 },
	],
	setModelDetailList: vi.fn(),
	setMinValueModelData: vi.fn(),
});

const useModelDataGridTabIdxSpy = vi.spyOn(
	useModelDataGridTabIdx,
	"useModelDataGridTabIdx",
);
const useModelDataGridTabIdxDefaultValue = {
	modelDataGridTabIdx: 0,
	setModelDataGridTabIdx: vi.fn(),
	trainingType: "D2D" as const,
};

// ------------------------------------------------------------------
// Tests
// ------------------------------------------------------------------
describe("TrainableModelDetail(view)", () => {
	afterEach(() => {
		vi.clearAllMocks();
		cleanup();
	});

	describe("trainingType が D2D の場合", () => {
		test("TrainingParametersD2D が描画される", () => {
			useModelDataGridTabIdxSpy.mockReturnValue(
				useModelDataGridTabIdxDefaultValue,
			);

			render(<TrainableModelDetail />);

			// TitleBar は 2 回呼ばれる (Training Data / Training Parameters)
			expect(TitleBarMock).toHaveBeenCalledTimes(2);
			expect(TitleBarMock).toHaveBeenNthCalledWith(1, {
				title: "Training Data",
				enableShadow: true,
				sx: { height: "36px" },
			});
			expect(TitleBarMock).toHaveBeenNthCalledWith(2, {
				title: "Training Parameters",
				enableShadow: true,
				sx: { height: "36px" },
			});

			// TrainingData
			expect(TrainingDataMock).toHaveBeenCalledTimes(1);
			expect(TrainingDataMock).toHaveBeenCalledWith({
				dataList: [
					{ item: "detail1", value: "value1" },
					{ item: "detail2", value: 2 },
				],
			});

			// ModelNameSetting
			expect(ModelNameSettingMock).toHaveBeenCalledTimes(1);

			// ReExecuteTrainingButton
			expect(ReExecuteTrainingButtonMock).toHaveBeenCalledTimes(1);
			expect(ReExecuteTrainingButtonMock).toHaveBeenCalledWith({
				isBaseModelUsing: true,
			});

			// TrainingParametersD2D が描画される
			expect(TrainingParametersD2DMock).toHaveBeenCalledTimes(1);
			expect(TrainingParametersD2DMock).toHaveBeenCalledWith({
				isBaseModelUsing: true,
			});

			// TrainingParametersD2DB は描画されない
			expect(TrainingParametersD2DBMock).toHaveBeenCalledTimes(0);

			// Allotment (外部ライブラリ)
			expect(AllotmentMock).toHaveBeenCalledTimes(1);
			expect(AllotmentMock).toHaveBeenCalledWith({
				vertical: true,
				children: expect.anything(),
			});

			// Allotment.Pane
			expect(AllotmentPaneMock).toHaveBeenCalledTimes(1);
			expect(AllotmentPaneMock).toHaveBeenCalledWith({
				minSize: 48,
				maxSize: 48,
				children: expect.anything(),
			});
		});
	});

	describe("trainingType が D2DB の場合", () => {
		test("TrainingParametersD2DB が描画される", () => {
			useModelDataGridTabIdxSpy.mockReturnValue({
				...useModelDataGridTabIdxDefaultValue,
				trainingType: "D2DB",
			});

			render(<TrainableModelDetail />);

			// TitleBar は 2 回呼ばれる (Training Data / Training Parameters)
			expect(TitleBarMock).toHaveBeenCalledTimes(2);
			expect(TitleBarMock).toHaveBeenNthCalledWith(1, {
				title: "Training Data",
				enableShadow: true,
				sx: { height: "36px" },
			});
			expect(TitleBarMock).toHaveBeenNthCalledWith(2, {
				title: "Training Parameters",
				enableShadow: true,
				sx: { height: "36px" },
			});

			// TrainingData
			expect(TrainingDataMock).toHaveBeenCalledTimes(1);
			expect(TrainingDataMock).toHaveBeenCalledWith({
				dataList: [
					{ item: "detail1", value: "value1" },
					{ item: "detail2", value: 2 },
				],
			});

			// ModelNameSetting
			expect(ModelNameSettingMock).toHaveBeenCalledTimes(1);

			// ReExecuteTrainingButton
			expect(ReExecuteTrainingButtonMock).toHaveBeenCalledTimes(1);
			expect(ReExecuteTrainingButtonMock).toHaveBeenCalledWith({
				isBaseModelUsing: true,
			});

			// TrainingParametersD2D は描画されない
			expect(TrainingParametersD2DMock).toHaveBeenCalledTimes(0);

			// TrainingParametersD2DB が描画される
			expect(TrainingParametersD2DBMock).toHaveBeenCalledTimes(1);

			// Allotment (外部ライブラリ)
			expect(AllotmentMock).toHaveBeenCalledTimes(1);
			expect(AllotmentMock).toHaveBeenCalledWith({
				vertical: true,
				children: expect.anything(),
			});

			// Allotment.Pane
			expect(AllotmentPaneMock).toHaveBeenCalledTimes(1);
			expect(AllotmentPaneMock).toHaveBeenCalledWith({
				minSize: 48,
				maxSize: 48,
				children: expect.anything(),
			});
		});
	});
});
