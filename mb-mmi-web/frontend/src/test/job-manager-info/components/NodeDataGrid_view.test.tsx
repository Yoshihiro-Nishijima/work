import { cleanup, render, screen } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import * as useNodeList from "~/features/job-manager-info/hooks/useNodeList";
import * as useSelectedJobInfo from "~/features/job-manager-info/hooks/useSelectedJobInfo";
import type { NodeData } from "~/features/job-manager-info/types";
import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

const namespace = "NodeDataGrid_view.test";

// MUI DataGridPro をキャプチャするモックに差し替え
vi.mock("@mui/x-data-grid-pro", () => {
	const handle = defineComponentCapture("DataGridPro", {
		testId: "datagridpro-mock",
		renderLabel: (props) => {
			const p = props as { children?: React.ReactNode };
			return p.children ?? "DATAGRID";
		},
		namespace: "NodeDataGrid_view.test",
	});
	registerToGlobalRegistry(handle);
	return { DataGridPro: handle.comp };
});

import { NodeDataGrid } from "~/features/job-manager-info/components/NodeDataGrid";

describe("NodeDataGrid Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		resetGlobalCaptureRegistry(namespace);
	});
	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	/**
	 * テストデータ生成
	 * @param count
	 * @returns
	 */
	function generateTestDataList(count: number): NodeData[] {
		const datalist: NodeData[] = [];
		for (let i = 1; i < count + 1; i++) {
			datalist.push({
				name: `comp${(`0${i}`).slice(-2)}`,
				state: `offline${i}`,
				cpus: 40,
				memoryGiB: 251.1,
			});
		}
		return datalist;
	}

	const useSelectedJobInfoSpy = vi.spyOn(
		useSelectedJobInfo,
		"useSelectedJobInfo",
	);
	const selectedToolDataJobName: string = "";
	const setSelectedToolDataJobName = vi.fn();
	const selectedResultsJobName: string = "";
	const setSelectedResultsJobName = vi.fn();
	const selectedDesignJobName: string = "";
	const setSelectedDesignJobName = vi.fn();
	const selectedNodeJobName: string = "";
	const setSelectedNodeJobName = vi.fn();

	const useNodeListSpy = vi.spyOn(useNodeList, "useNodeList");

	test("DataGridProが描画される場合、渡される主要 props が期待通りであること", () => {
		useSelectedJobInfoSpy.mockReturnValue({
			selectedToolDataJobName,
			setSelectedToolDataJobName,
			selectedResultsJobName,
			setSelectedResultsJobName,
			selectedDesignJobName,
			setSelectedDesignJobName,
			selectedNodeJobName: "comp02",
			setSelectedNodeJobName,
		});

		const nodeList: NodeData[] = generateTestDataList(3);
		useNodeListSpy.mockReturnValue({ nodeList });

		render(<NodeDataGrid />);

		const dg = getFromGlobalRegistry("DataGridPro", namespace);
		expect(dg).toBeDefined();
		const captured = (dg?.getCaptured() ?? [])[0] as Record<string, unknown>;

		// sx の検証
		expect(captured.sx).toMatchObject({ height: "100%", border: 0 });

		// 高さ系の検証
		expect(captured.columnHeaderHeight).toBe(40);
		expect(captured.rowHeight).toBe(40);

		// フラグ類の検証
		expect(captured.disableMultipleRowSelection).toBeTruthy();
		expect(captured.hideFooterSelectedRowCount).toBeTruthy();
		expect(captured.hideFooter).toBeTruthy();
		expect(captured.disableColumnMenu).toBeTruthy();

		// rows の検証
		const rows = captured.rows as NodeData[];
		expect(rows).toBe(nodeList);

		// getRowId の挙動を検証
		const getRowId = captured.getRowId as (row: NodeData) => string;
		expect(getRowId(nodeList[0])).toBe("comp01");

		// rowSelectionModel の検証
		expect(Array.isArray(captured.rowSelectionModel)).toBeTruthy();
		expect(captured.rowSelectionModel).toEqual(["comp02"]);

		// columns の検証（headerName と sortable）
		const cols = captured.columns as {
			headerName?: string;
			sortable?: boolean;
		}[];
		expect(cols).toBeDefined();
		expect(cols.map((c) => c.headerName)).toEqual([
			"Name",
			"State",
			"Memory Size [MB]",
			"CPU Threads",
		]);
		expect(cols.every((c) => c.sortable === false)).toBeTruthy();
	});

	test("nodeListが空の場合、何も表示されない", async () => {
		useSelectedJobInfoSpy.mockReturnValue({
			selectedToolDataJobName,
			setSelectedToolDataJobName,
			selectedResultsJobName,
			setSelectedResultsJobName,
			selectedDesignJobName,
			setSelectedDesignJobName,
			selectedNodeJobName,
			setSelectedNodeJobName,
		});

		const nodeList: NodeData[] = [];

		useNodeListSpy.mockReturnValue({
			nodeList,
		});

		render(<NodeDataGrid />);
		// データがないことを確認
		expect(screen.queryByText("offline1")).toBeNull();
		expect(useNodeListSpy).toBeCalled();
	});

	test("nodeListに1件存在する場合、1行のデータが表示される", async () => {
		useSelectedJobInfoSpy.mockReturnValue({
			selectedToolDataJobName,
			setSelectedToolDataJobName,
			selectedResultsJobName,
			setSelectedResultsJobName,
			selectedDesignJobName,
			setSelectedDesignJobName,
			selectedNodeJobName,
			setSelectedNodeJobName,
		});

		const nodeList: NodeData[] = generateTestDataList(1);
		useNodeListSpy.mockReturnValue({
			nodeList,
		});

		render(<NodeDataGrid />);

		// DataGridPro モックに渡された rows を検証する
		const dg1 = getFromGlobalRegistry("DataGridPro", namespace);
		expect(dg1).toBeDefined();
		const captured1 = (dg1?.getCaptured() ?? [])[0] as Record<string, unknown>;
		const rows1 = captured1.rows as NodeData[];
		expect(rows1).toHaveLength(1);
		expect(rows1[0].state).toBe("offline1");
		expect(useNodeListSpy).toBeCalled();
	});

	test("nodeListに2件存在する場合、2行のデータが表示される", async () => {
		useSelectedJobInfoSpy.mockReturnValue({
			selectedToolDataJobName,
			setSelectedToolDataJobName,
			selectedResultsJobName,
			setSelectedResultsJobName,
			selectedDesignJobName,
			setSelectedDesignJobName,
			selectedNodeJobName,
			setSelectedNodeJobName,
		});

		const nodeList: NodeData[] = generateTestDataList(2);
		useNodeListSpy.mockReturnValue({
			nodeList,
		});

		render(<NodeDataGrid />);

		// DataGridPro モックに渡された rows を検証する
		const dg2 = getFromGlobalRegistry("DataGridPro", namespace);
		expect(dg2).toBeDefined();
		const captured2 = (dg2?.getCaptured() ?? [])[0] as Record<string, unknown>;
		const rows2 = captured2.rows as NodeData[];
		expect(rows2).toHaveLength(2);
		expect(rows2[0].state).toBe("offline1");
		expect(rows2[1].state).toBe("offline2");
		expect(useNodeListSpy).toBeCalled();
	});

	test("onRowSelectionModelChangeを動作させた場合", () => {
		useSelectedJobInfoSpy.mockReturnValue({
			selectedToolDataJobName,
			setSelectedToolDataJobName,
			selectedResultsJobName,
			setSelectedResultsJobName,
			selectedDesignJobName,
			setSelectedDesignJobName,
			selectedNodeJobName,
			setSelectedNodeJobName,
		});

		const nodeList: NodeData[] = generateTestDataList(11);
		useNodeListSpy.mockReturnValue({
			nodeList,
		});

		render(<NodeDataGrid />);

		// DataGridPro に渡された onRowSelectionModelChange を直接呼んで選択をシミュレート
		const dg = getFromGlobalRegistry("DataGridPro", namespace);
		expect(dg).toBeDefined();
		const captured = (dg?.getCaptured() ?? [])[0] as Record<string, unknown>;
		const onRowSelectionModelChange = captured.onRowSelectionModelChange as (
			ids: string[],
		) => void;
		onRowSelectionModelChange([nodeList[1].name]);
		expect(setSelectedNodeJobName).toBeCalledWith(nodeList[1].name);
	});

	test("onRowSelectionModelChangeをselectedRowIdxが空配列の状態で動作させた場合", () => {
		// Arrange
		useSelectedJobInfoSpy.mockReturnValue({
			selectedToolDataJobName,
			setSelectedToolDataJobName,
			selectedResultsJobName,
			setSelectedResultsJobName,
			selectedDesignJobName,
			setSelectedDesignJobName,
			selectedNodeJobName,
			setSelectedNodeJobName,
		});

		const nodeList: NodeData[] = generateTestDataList(3);
		useNodeListSpy.mockReturnValue({
			nodeList,
		});

		render(<NodeDataGrid />);

		// Act: DataGridPro に渡された onRowSelectionModelChange を空配列で呼ぶ
		const dgs = getFromGlobalRegistry("DataGridPro", namespace);
		expect(dgs).toBeDefined();
		const captured = (dgs?.getCaptured() ?? [])[0] as Record<string, unknown>;
		const onRowSelectionModelChange = captured.onRowSelectionModelChange as (
			ids: string[],
		) => void;
		onRowSelectionModelChange([]);

		// Assert: setSelectedNodeJobName は呼ばれない
		expect(setSelectedNodeJobName).not.toHaveBeenCalled();
	});

	test("グリッドヘッダーメニューが表示されないことの確認", async () => {
		useSelectedJobInfoSpy.mockReturnValue({
			selectedToolDataJobName,
			setSelectedToolDataJobName,
			selectedResultsJobName,
			setSelectedResultsJobName,
			selectedDesignJobName,
			setSelectedDesignJobName,
			selectedNodeJobName,
			setSelectedNodeJobName,
		});

		const nodeList: NodeData[] = [];
		useNodeListSpy.mockReturnValue({
			nodeList,
		});

		render(<NodeDataGrid />);
		// カラムメニューがないことを確認
		expect(
			document.getElementsByClassName("MuiDataGrid-menuIconButton")[0],
		).not.toBeDefined();
		// カラムソートメニューがないことを確認
		expect(screen.queryByTitle("Sort")).toBeNull();
		expect(useNodeListSpy).toBeCalled();
	});
});
