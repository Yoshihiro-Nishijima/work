import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as useJobManagerInfoTabIdx from "~/features/job-manager-info/hooks/useJobManagerInfoTabIdx";

// ------------------------------------------------------------------
// モック関数定義 (vi.mock内で参照するため、先に宣言)
// ------------------------------------------------------------------
const ToolDataDataGridMock = vi.fn();
const ResultsDataGridMock = vi.fn();
const ModelDataGridTabMock = vi.fn();
const DesignDataGridMock = vi.fn();
const NodeDataGridMock = vi.fn();
const TabsMock = vi.fn();

// ------------------------------------------------------------------
// vi.mock() 各種コンポーネントモック
// ------------------------------------------------------------------
vi.mock("~/features/job-manager-info/components/ToolDataDataGrid", () => ({
	ToolDataDataGrid: (props: Record<string, unknown>) => {
		ToolDataDataGridMock(props);
		return <div data-testid="tool-data-grid-mock">ToolDataDataGrid</div>;
	},
}));

vi.mock("~/features/job-manager-info/components/ResultsDataGrid", () => ({
	ResultsDataGrid: (props: Record<string, unknown>) => {
		ResultsDataGridMock(props);
		return <div data-testid="results-data-grid-mock">ResultsDataGrid</div>;
	},
}));

vi.mock("~/features/job-manager-info/layouts/ModelDataGridTab", () => ({
	ModelDataGridTab: (props: Record<string, unknown>) => {
		ModelDataGridTabMock(props);
		return <div data-testid="model-data-grid-tab-mock">ModelDataGridTab</div>;
	},
}));

vi.mock("~/features/job-manager-info/components/DesignDataGrid", () => ({
	DesignDataGrid: (props: Record<string, unknown>) => {
		DesignDataGridMock(props);
		return <div data-testid="design-data-grid-mock">DesignDataGrid</div>;
	},
}));

vi.mock("~/features/job-manager-info/components/NodeDataGrid", () => ({
	NodeDataGrid: (props: Record<string, unknown>) => {
		NodeDataGridMock(props);
		return <div data-testid="node-data-grid-mock">NodeDataGrid</div>;
	},
}));

vi.mock("~/components/layouts", () => ({
	Tabs: (props: {
		labels: string[];
		panels: JSX.Element[];
		setIdxAction: (idx: number) => void;
		initIdx: number;
		style: Record<string, string>;
		tabStyle: Record<string, string>;
	}) => {
		TabsMock(props);
		return <div data-testid="tabs-mock">Tabs</div>;
	},
}));

// 対象コンポーネント import
import { JobManagerInfo } from "~/features/job-manager-info";

// ------------------------------------------------------------------
// Hook mocks
// ------------------------------------------------------------------
const useJobManagerInfoTabIdxSpy = vi.spyOn(
	useJobManagerInfoTabIdx,
	"useJobManagerInfoTabIdx",
);
const setTabIdx = vi.fn();

// ------------------------------------------------------------------
// Tests
// ------------------------------------------------------------------
describe("JobManagerInfo(view)", () => {
	afterEach(() => {
		vi.clearAllMocks();
		cleanup();
	});

	test("Tabs コンポーネントに正しいプロパティが渡される", () => {
		useJobManagerInfoTabIdxSpy.mockReturnValue({ setTabIdx });
		render(<JobManagerInfo />);

		// Tabsコンポーネントが呼ばれることを確認
		expect(TabsMock).toHaveBeenCalledTimes(1);

		const callArgs = TabsMock.mock.calls[0][0];

		// labels の検証
		expect(callArgs.labels).toEqual([
			"TOOL DATA",
			"RESULTS",
			"MODEL",
			"DESIGN",
			"NODE",
		]);

		// initIdx の検証 (RESULTS タブ = index 1)
		expect(callArgs.initIdx).toBe(1);

		// setIdxAction の検証
		expect(callArgs.setIdxAction).toBe(setTabIdx);

		// style の検証
		expect(callArgs.style).toEqual({
			height: "calc(100% - 36px)",
		});

		// tabStyle の検証
		expect(callArgs.tabStyle).toEqual({
			minHeight: "36px",
			height: "36px",
		});

		// panels の検証 (5つのパネルが存在)
		expect(callArgs.panels).toHaveLength(5);
		expect(Array.isArray(callArgs.panels)).toBe(true);

		// 各パネルの内容を検証
		expect(callArgs.panels[0].type.name).toBe("ToolDataDataGrid");
		expect(callArgs.panels[0].key).toBe("0");

		expect(callArgs.panels[1].type.name).toBe("ResultsDataGrid");
		expect(callArgs.panels[1].key).toBe("1");

		expect(callArgs.panels[2].type.name).toBe("ModelDataGridTab");
		expect(callArgs.panels[2].key).toBe("2");

		expect(callArgs.panels[3].type.name).toBe("DesignDataGrid");
		expect(callArgs.panels[3].key).toBe("3");

		expect(callArgs.panels[4].type.name).toBe("NodeDataGrid");
		expect(callArgs.panels[4].key).toBe("4");
	});

	test("useJobManagerInfoTabIdx が正しい引数(タブインデクス)で呼ばれる", () => {
		useJobManagerInfoTabIdxSpy.mockReturnValue({ setTabIdx });
		render(<JobManagerInfo />);

		// useJobManagerInfoTabIdx が呼ばれることを確認
		expect(useJobManagerInfoTabIdxSpy).toHaveBeenCalledTimes(1);

		// 引数の検証
		// INIT_IDX = 1, RESULTS_IDX = 1, MODEL_IDX = 2
		expect(useJobManagerInfoTabIdxSpy).toHaveBeenCalledWith(1, 1, 2);
	});
});
