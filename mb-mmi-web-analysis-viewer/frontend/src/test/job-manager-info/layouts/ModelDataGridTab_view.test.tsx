import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as useModelDataGridTabIdx from "~/features/job-manager-info/hooks/useModelDataGridTabIdx";

// ------------------------------------------------------------------
// モック関数定義 (vi.mock内で参照するため、先に宣言)
// ------------------------------------------------------------------
const TrainableDataGridMock = vi.fn();
const TabsMock = vi.fn();

// ------------------------------------------------------------------
// vi.mock() 各種コンポーネントモック
// ------------------------------------------------------------------
vi.mock("~/features/job-manager-info/components/TrainableDataGrid", () => ({
	TrainableDataGrid: (props: { type: string }) => {
		TrainableDataGridMock(props);
		return (
			<div data-testid="trainable-grid-mock">
				TrainableDataGrid({props.type})
			</div>
		);
	},
}));

vi.mock("~/components/layouts", () => ({
	Tabs: (props: {
		labels: string[];
		panels: JSX.Element[];
		style: Record<string, string>;
		tabStyle: Record<string, string>;
		initIdx: number;
		currentIdx: number;
		setCurrentIdx: (idx: number) => void;
	}) => {
		TabsMock(props);
		return <div data-testid="tabs-mock">Tabs</div>;
	},
}));

// 対象コンポーネント import
import { ModelDataGridTab } from "~/features/job-manager-info/layouts/ModelDataGridTab";

// ------------------------------------------------------------------
// Hook mocks
// ------------------------------------------------------------------
const useModelDataGridTabIdxSpy = vi.spyOn(
	useModelDataGridTabIdx,
	"useModelDataGridTabIdx",
);
const setModelDataGridTabIdx = vi.fn();

// ------------------------------------------------------------------
// Tests
// ------------------------------------------------------------------
describe("ModelDataGridTab(view)", () => {
	afterEach(() => {
		vi.clearAllMocks();
		cleanup();
	});

	test("Tabs コンポーネントに正しいプロパティが渡される", () => {
		useModelDataGridTabIdxSpy.mockReturnValue({
			modelDataGridTabIdx: 0,
			setModelDataGridTabIdx,
			trainingType: "D2D",
		});
		render(<ModelDataGridTab />);

		// Tabs コンポーネントが呼ばれることを確認
		expect(TabsMock).toHaveBeenCalledTimes(1);

		const callArgs = TabsMock.mock.calls[0][0];

		// labels の検証
		expect(callArgs.labels).toEqual(["Trainable D2D", "Trainable D2DB"]);

		// initIdx の検証
		expect(callArgs.initIdx).toBe(0);

		// currentIdx の検証
		expect(callArgs.currentIdx).toBe(0);

		// setCurrentIdx の検証
		expect(callArgs.setCurrentIdx).toBe(setModelDataGridTabIdx);

		// style の検証
		expect(callArgs.style).toEqual({
			height: "calc(100% - 36px)",
		});

		// tabStyle の検証
		expect(callArgs.tabStyle).toEqual({
			minHeight: "36px",
			height: "36px",
		});

		// panels の検証 (2つのパネルが存在)
		expect(callArgs.panels).toHaveLength(2);
		expect(Array.isArray(callArgs.panels)).toBe(true);

		// 各パネルの内容を検証
		expect(callArgs.panels[0].type.name).toBe("TrainableDataGrid");
		expect(callArgs.panels[0].key).toBe("1");
		expect(callArgs.panels[0].props.type).toBe("D2D");

		expect(callArgs.panels[1].type.name).toBe("TrainableDataGrid");
		expect(callArgs.panels[1].key).toBe("2");
		expect(callArgs.panels[1].props.type).toBe("D2DB");
	});

	test("useModelDataGridTabIdx が呼ばれる", () => {
		useModelDataGridTabIdxSpy.mockReturnValue({
			modelDataGridTabIdx: 0,
			setModelDataGridTabIdx,
			trainingType: "D2D",
		});
		render(<ModelDataGridTab />);

		// useModelDataGridTabIdx が呼ばれることを確認
		expect(useModelDataGridTabIdxSpy).toHaveBeenCalledTimes(1);

		// 引数なしで呼ばれることを確認
		expect(useModelDataGridTabIdxSpy).toHaveBeenCalledWith();
	});

	test("modelDataGridTabIdx が変更されると currentIdx に反映される", () => {
		useModelDataGridTabIdxSpy.mockReturnValue({
			modelDataGridTabIdx: 1,
			setModelDataGridTabIdx,
			trainingType: "D2DB",
		});
		render(<ModelDataGridTab />);

		const callArgs = TabsMock.mock.calls[0][0];

		// currentIdx の検証
		expect(callArgs.currentIdx).toBe(1);
	});
});
