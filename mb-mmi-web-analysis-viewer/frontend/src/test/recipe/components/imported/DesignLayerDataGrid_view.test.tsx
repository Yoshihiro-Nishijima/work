import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import { DesignLayerDataGrid } from "~/features/recipe/components/imported";
import * as useDesignLayers from "~/features/recipe/hooks/useDesignLayers";
import type { FlatDesignLayer } from "~/features/recipe/types";
import { assertDataGridColumns } from "~/utils/testDataGridColumns";

describe("DesignLayerDataGrid Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	/**
	 * テストデータ生成
	 * @param count
	 * @returns
	 */
	function genrateTestDataList(count: number): FlatDesignLayer[] {
		const datalist: FlatDesignLayer[] = [];
		for (let i = 1; i < count + 1; i++) {
			datalist.push({
				layerID: i + 1000,
				type: "Target",
				tone: "Clear",
				process: "Normal",
				layerNo: i,
				dataType: 1,
				id: i,
				parentID: 1,
				filterDilationX: 1,
				filterDilationY: 1,
			});
		}
		return datalist;
	}

	test("カラム定義検証", () => {
		const useDesignLayersSpy = vi.spyOn(useDesignLayers, "useDesignLayers");
		const designLayers: FlatDesignLayer[] = genrateTestDataList(1);
		const deletableLayerID = false;
		const addableLayerNo = false;
		const deletableLayerNo = false;
		const setSelectedRow = vi.fn();
		const addLayer = vi.fn();
		const addLayerNo = vi.fn();
		const removeLayer = vi.fn();
		const removeLayerNo = vi.fn();
		const updateRow = vi.fn();

		useDesignLayersSpy.mockReturnValue({
			designLayers,
			deletableLayerID,
			addableLayerNo,
			deletableLayerNo,
			setSelectedRow,
			addLayer,
			addLayerNo,
			removeLayer,
			removeLayerNo,
			updateRow,
		});

		render(<DesignLayerDataGrid />);

		// フィールド名と見出しが期待通りか検証
		assertDataGridColumns(screen, [
			{ field: "layerID", headerText: "Layer ID" },
			{ field: "type", headerText: "Type" },
			{ field: "tone", headerText: "Tone" },
			{ field: "process", headerText: "Process" },
			{ field: "layerNo", headerText: "Layer No" },
			{ field: "dataType", headerText: "Data Type" },
			{ field: "filterDilationX", headerText: "X" },
			{ field: "filterDilationY", headerText: "Y" },
		]);
	});

	test("DesignLayerDataGrid カラムグループ（Filter Dilation）表示確認", () => {
		const useDesignLayersSpy = vi.spyOn(useDesignLayers, "useDesignLayers");
		const designLayers: FlatDesignLayer[] = genrateTestDataList(1);
		const deletableLayerID = false;
		const addableLayerNo = false;
		const deletableLayerNo = false;
		const setSelectedRow = vi.fn();
		const addLayer = vi.fn();
		const addLayerNo = vi.fn();
		const removeLayer = vi.fn();
		const removeLayerNo = vi.fn();
		const updateRow = vi.fn();

		useDesignLayersSpy.mockReturnValue({
			designLayers,
			deletableLayerID,
			addableLayerNo,
			deletableLayerNo,
			setSelectedRow,
			addLayer,
			addLayerNo,
			removeLayer,
			removeLayerNo,
			updateRow,
		});

		const { container } = render(<DesignLayerDataGrid />);

		// Filter Dilationグループヘッダーの存在確認
		expect(
			screen.queryByRole("columnheader", { name: "Filter Dilation" }),
		).not.toBeNull();

		// Filter Dilation配下のX, Yカラムが存在することを確認
		const filterDilationGroup = container.querySelector(
			".col-filterDilation-group",
		);
		if (filterDilationGroup) {
			const groupQueries = within(filterDilationGroup as HTMLElement);
			expect(
				groupQueries.queryByRole("columnheader", { name: "X" }),
			).not.toBeNull();
			expect(
				groupQueries.queryByRole("columnheader", { name: "Y" }),
			).not.toBeNull();
		}
	});

	test("DesignLayerDataGrid 0件描画", async () => {
		const useDesignLayersSpy = vi.spyOn(useDesignLayers, "useDesignLayers");
		const designLayers: FlatDesignLayer[] = [];
		const deletableLayerID: boolean = false;
		const addableLayerNo: boolean = false;
		const deletableLayerNo: boolean = false;
		const setSelectedRow = vi.fn();
		const addLayer = vi.fn();
		const addLayerNo = vi.fn();
		const removeLayer = vi.fn();
		const removeLayerNo = vi.fn();
		const updateRow = vi.fn();

		useDesignLayersSpy.mockReturnValue({
			designLayers,
			deletableLayerID,
			addableLayerNo,
			deletableLayerNo,
			setSelectedRow,
			addLayer,
			addLayerNo,
			removeLayer,
			removeLayerNo,
			updateRow,
		});

		render(<DesignLayerDataGrid />);
		expect(screen.queryByText("No rows")).not.toBeNull();

		expect(useDesignLayersSpy).toBeCalledTimes(1);
	});

	test("DesignLayerDataGrid 1件描画", async () => {
		const useDesignLayersSpy = vi.spyOn(useDesignLayers, "useDesignLayers");
		const designLayers: FlatDesignLayer[] = genrateTestDataList(1);
		const deletableLayerID: boolean = false;
		const addableLayerNo: boolean = false;
		const deletableLayerNo: boolean = false;
		const setSelectedRow = vi.fn();
		const addLayer = vi.fn();
		const addLayerNo = vi.fn();
		const removeLayer = vi.fn();
		const removeLayerNo = vi.fn();
		const updateRow = vi.fn();

		useDesignLayersSpy.mockReturnValue({
			designLayers,
			deletableLayerID,
			addableLayerNo,
			deletableLayerNo,
			setSelectedRow,
			addLayer,
			addLayerNo,
			removeLayer,
			removeLayerNo,
			updateRow,
		});

		render(<DesignLayerDataGrid />);
		expect(screen.queryByText("1,001")).not.toBeNull();
		expect(screen.queryByDisplayValue("1,002")).toBeNull();
		expect(useDesignLayersSpy).toBeCalledTimes(1);
	});

	test("DesignLayerDataGrid 2件描画", async () => {
		const useDesignLayersSpy = vi.spyOn(useDesignLayers, "useDesignLayers");
		const designLayers: FlatDesignLayer[] = genrateTestDataList(2);
		const deletableLayerID: boolean = false;
		const addableLayerNo: boolean = false;
		const deletableLayerNo: boolean = false;
		const setSelectedRow = vi.fn();
		const addLayer = vi.fn();
		const addLayerNo = vi.fn();
		const removeLayer = vi.fn();
		const removeLayerNo = vi.fn();
		const updateRow = vi.fn();

		useDesignLayersSpy.mockReturnValue({
			designLayers,
			deletableLayerID,
			addableLayerNo,
			deletableLayerNo,
			setSelectedRow,
			addLayer,
			addLayerNo,
			removeLayer,
			removeLayerNo,
			updateRow,
		});

		render(<DesignLayerDataGrid />);
		expect(screen.queryByText("1,001")).not.toBeNull();
		expect(screen.queryByText("1,002")).not.toBeNull();
		expect(useDesignLayersSpy).toBeCalledTimes(1);
	});

	test("DesignLayerDataGrid getRowClassName border_none返却確認（最下行以外、かつ次行がLayerID行でない場合）", async () => {
		const useDesignLayersSpy = vi.spyOn(useDesignLayers, "useDesignLayers");
		const designLayers: FlatDesignLayer[] = genrateTestDataList(2);
		designLayers[1].layerID = undefined;
		const deletableLayerID: boolean = false;
		const addableLayerNo: boolean = false;
		const deletableLayerNo: boolean = false;
		const setSelectedRow = vi.fn();
		const addLayer = vi.fn();
		const addLayerNo = vi.fn();
		const removeLayer = vi.fn();
		const removeLayerNo = vi.fn();
		const updateRow = vi.fn();

		useDesignLayersSpy.mockReturnValue({
			designLayers,
			deletableLayerID,
			addableLayerNo,
			deletableLayerNo,
			setSelectedRow,
			addLayer,
			addLayerNo,
			removeLayer,
			removeLayerNo,
			updateRow,
		});

		const { container } = render(<DesignLayerDataGrid />);
		const rows = container.querySelectorAll(".MuiDataGrid-row");
		expect(rows.length).toBe(2);

		// class="border_none"が設定されていることを確認
		const row1 = rows[0];
		expect(row1.classList.contains("border_bottom")).toBe(false);
		expect(row1.classList.contains("border_none")).toBe(true);
	});

	test("DesignLayerDataGrid getRowClassName border_bottom返却確認（最下行以外、かつ次行がlayerID行の場合）", () => {
		const useDesignLayersSpy = vi.spyOn(useDesignLayers, "useDesignLayers");
		const designLayers: FlatDesignLayer[] = genrateTestDataList(2);
		designLayers[1].layerID = 1;
		const deletableLayerID = false;
		const addableLayerNo = false;
		const deletableLayerNo = false;
		const setSelectedRow = vi.fn();
		const addLayer = vi.fn();
		const addLayerNo = vi.fn();
		const removeLayer = vi.fn();
		const removeLayerNo = vi.fn();
		const updateRow = vi.fn();

		useDesignLayersSpy.mockReturnValue({
			designLayers,
			deletableLayerID,
			addableLayerNo,
			deletableLayerNo,
			setSelectedRow,
			addLayer,
			addLayerNo,
			removeLayer,
			removeLayerNo,
			updateRow,
		});

		const { container } = render(<DesignLayerDataGrid />);
		const rows = container.querySelectorAll(".MuiDataGrid-row");
		expect(rows.length).toBe(2);

		// class="border_bottomが設定されていることを確認
		const row1 = rows[0];
		expect(row1.classList.contains("border_bottom")).toBe(true);
		expect(row1.classList.contains("border_none")).toBe(false);
	});

	test("DesignLayerDataGrid getRowClassName border_bottom返却確認（最下行の場合）", () => {
		const useDesignLayersSpy = vi.spyOn(useDesignLayers, "useDesignLayers");
		const designLayers: FlatDesignLayer[] = genrateTestDataList(2);
		const deletableLayerID = false;
		const addableLayerNo = false;
		const deletableLayerNo = false;
		const setSelectedRow = vi.fn();
		const addLayer = vi.fn();
		const addLayerNo = vi.fn();
		const removeLayer = vi.fn();
		const removeLayerNo = vi.fn();
		const updateRow = vi.fn();

		useDesignLayersSpy.mockReturnValue({
			designLayers,
			deletableLayerID,
			addableLayerNo,
			deletableLayerNo,
			setSelectedRow,
			addLayer,
			addLayerNo,
			removeLayer,
			removeLayerNo,
			updateRow,
		});

		const { container } = render(<DesignLayerDataGrid />);
		const rows = container.querySelectorAll(".MuiDataGrid-row");
		expect(rows.length).toBe(2);

		// 最下行は border_bottom クラスが設定される
		const row1 = rows[1];
		expect(row1.classList.contains("border_bottom")).toBe(true);
		expect(row1.classList.contains("border_none")).toBe(false);
	});

	test("DesignLayerDataGrid processRowUpdate 呼出確認(正常)", async () => {
		const useDesignLayersSpy = vi.spyOn(useDesignLayers, "useDesignLayers");
		const designLayers: FlatDesignLayer[] = genrateTestDataList(2);
		const deletableLayerID: boolean = false;
		const addableLayerNo: boolean = false;
		const deletableLayerNo: boolean = false;
		const setSelectedRow = vi.fn();
		const addLayer = vi.fn();
		const addLayerNo = vi.fn();
		const removeLayer = vi.fn();
		const removeLayerNo = vi.fn();
		const updateRow = vi.fn();

		useDesignLayersSpy.mockReturnValue({
			designLayers,
			deletableLayerID,
			addableLayerNo,
			deletableLayerNo,
			setSelectedRow,
			addLayer,
			addLayerNo,
			removeLayer,
			removeLayerNo,
			updateRow,
		});

		render(<DesignLayerDataGrid />);
		const user = userEvent.setup();

		// 1行目のLayerIDセルをダブルクリック
		const cell1 = screen.queryAllByRole("cell")[0];
		await user.dblClick(cell1);

		const input = screen.getByDisplayValue(1001);
		expect(input.getAttribute("value")).toBe("1001");
		// 1000を入力
		await user.clear(input);
		await user.type(input, "1000");
		// 他セルに移動
		const cell2 = screen.queryAllByRole("cell")[1];
		await user.click(cell2);

		// 入力値に変更されている
		expect(input.getAttribute("value")).toBe("1000");

		expect(updateRow).toBeCalledTimes(1);
	});

	test("DesignLayerDataGrid parseNumber 呼出確認(負数入力の場合、0となる)", async () => {
		const useDesignLayersSpy = vi.spyOn(useDesignLayers, "useDesignLayers");
		const designLayers: FlatDesignLayer[] = genrateTestDataList(1);
		const deletableLayerID: boolean = false;
		const addableLayerNo: boolean = false;
		const deletableLayerNo: boolean = false;
		const setSelectedRow = vi.fn();
		const addLayer = vi.fn();
		const addLayerNo = vi.fn();
		const removeLayer = vi.fn();
		const removeLayerNo = vi.fn();
		const updateRow = vi.fn();

		useDesignLayersSpy.mockReturnValue({
			designLayers,
			deletableLayerID,
			addableLayerNo,
			deletableLayerNo,
			setSelectedRow,
			addLayer,
			addLayerNo,
			removeLayer,
			removeLayerNo,
			updateRow,
		});

		render(<DesignLayerDataGrid />);
		const user = userEvent.setup();

		// 1行目のLayerIDセルをダブルクリック
		const cell1 = screen.queryAllByRole("cell")[0];
		await user.dblClick(cell1);

		const input = screen.getByDisplayValue(1001);
		expect(input.getAttribute("value")).toBe("1001");
		// -1を入力
		await user.type(input, "-1");
		// 他セルに移動
		const cell2 = screen.queryAllByRole("cell")[1];
		await user.click(cell2);
		// 0に変更されている
		expect(input.getAttribute("value")).toBe("0");
	});

	test("DesignLayerDataGrid parseNumber 呼出確認(不正値入力の場合、空欄となる)", async () => {
		const useDesignLayersSpy = vi.spyOn(useDesignLayers, "useDesignLayers");
		const designLayers: FlatDesignLayer[] = genrateTestDataList(1);
		const deletableLayerID: boolean = false;
		const addableLayerNo: boolean = false;
		const deletableLayerNo: boolean = false;
		const setSelectedRow = vi.fn();
		const addLayer = vi.fn();
		const addLayerNo = vi.fn();
		const removeLayer = vi.fn();
		const removeLayerNo = vi.fn();
		const updateRow = vi.fn();

		useDesignLayersSpy.mockReturnValue({
			designLayers,
			deletableLayerID,
			addableLayerNo,
			deletableLayerNo,
			setSelectedRow,
			addLayer,
			addLayerNo,
			removeLayer,
			removeLayerNo,
			updateRow,
		});

		render(<DesignLayerDataGrid />);
		const user = userEvent.setup();

		// 1行目のLayerIDセルをダブルクリック
		const cell1 = screen.queryAllByRole("cell")[0];
		await user.dblClick(cell1);

		const input = screen.getByDisplayValue(1001);
		expect(input.getAttribute("value")).toBe("1001");
		// 2-を入力
		await user.clear(input);
		await user.type(input, "2-");
		// 他セルに移動
		const cell2 = screen.queryAllByRole("cell")[1];
		await user.click(cell2);

		// 0に変更されている
		expect(input.getAttribute("value")).toBe("0");
	});

	test("DesignLayerDataGrid parseNumber 呼出確認(小数入力の場合、小数点以下が切り捨てられる)", async () => {
		const useDesignLayersSpy = vi.spyOn(useDesignLayers, "useDesignLayers");
		const designLayers: FlatDesignLayer[] = genrateTestDataList(1);
		const deletableLayerID: boolean = false;
		const addableLayerNo: boolean = false;
		const deletableLayerNo: boolean = false;
		const setSelectedRow = vi.fn();
		const addLayer = vi.fn();
		const addLayerNo = vi.fn();
		const removeLayer = vi.fn();
		const removeLayerNo = vi.fn();
		const updateRow = vi.fn();

		useDesignLayersSpy.mockReturnValue({
			designLayers,
			deletableLayerID,
			addableLayerNo,
			deletableLayerNo,
			setSelectedRow,
			addLayer,
			addLayerNo,
			removeLayer,
			removeLayerNo,
			updateRow,
		});

		render(<DesignLayerDataGrid />);
		const user = userEvent.setup();

		// 1行目のLayerIDセルをダブルクリック
		const cell1 = screen.queryAllByRole("cell")[0];
		await user.dblClick(cell1);

		const input = screen.getByDisplayValue(1001);
		expect(input.getAttribute("value")).toBe("1001");
		// 1.23を入力
		await user.clear(input);
		await user.type(input, "1.23");
		// 他セルに移動
		const cell2 = screen.queryAllByRole("cell")[1];
		await user.click(cell2);

		// 小数点以下が切り捨てられて1に変更される
		expect(input.getAttribute("value")).toBe("1");
	});

	test("DesignLayerDataGrid parseNumber 呼出確認(整数入力の場合、入力値のままとなる)", async () => {
		const useDesignLayersSpy = vi.spyOn(useDesignLayers, "useDesignLayers");
		const designLayers: FlatDesignLayer[] = genrateTestDataList(2);
		const deletableLayerID: boolean = false;
		const addableLayerNo: boolean = false;
		const deletableLayerNo: boolean = false;
		const setSelectedRow = vi.fn();
		const addLayer = vi.fn();
		const addLayerNo = vi.fn();
		const removeLayer = vi.fn();
		const removeLayerNo = vi.fn();
		const updateRow = vi.fn();

		useDesignLayersSpy.mockReturnValue({
			designLayers,
			deletableLayerID,
			addableLayerNo,
			deletableLayerNo,
			setSelectedRow,
			addLayer,
			addLayerNo,
			removeLayer,
			removeLayerNo,
			updateRow,
		});

		render(<DesignLayerDataGrid />);
		const user = userEvent.setup();

		// 1行目のLayerIDセルをダブルクリック
		const cell1 = screen.queryAllByRole("cell")[0];
		await user.dblClick(cell1);

		const input = screen.getByDisplayValue(1001);
		expect(input.getAttribute("value")).toBe("1001");
		// 99を入力
		await user.clear(input);
		await user.type(input, "99");
		// 他セルに移動
		const cell2 = screen.queryAllByRole("cell")[1];
		await user.click(cell2);

		// 99がそのまま設定される
		expect(input.getAttribute("value")).toBe("99");
	});
	test("DesignLayerDataGrid 1件描画 isTestRun: true", async () => {
		const useDesignLayersSpy = vi.spyOn(useDesignLayers, "useDesignLayers");
		const designLayers: FlatDesignLayer[] = genrateTestDataList(1);
		const deletableLayerID: boolean = false;
		const addableLayerNo: boolean = false;
		const deletableLayerNo: boolean = false;
		const setSelectedRow = vi.fn();
		const addLayer = vi.fn();
		const addLayerNo = vi.fn();
		const removeLayer = vi.fn();
		const removeLayerNo = vi.fn();
		const updateRow = vi.fn();

		useDesignLayersSpy.mockReturnValue({
			designLayers,
			deletableLayerID,
			addableLayerNo,
			deletableLayerNo,
			setSelectedRow,
			addLayer,
			addLayerNo,
			removeLayer,
			removeLayerNo,
			updateRow,
		});

		render(<DesignLayerDataGrid isTestRun />);
		const cell1 = screen.queryAllByRole("cell")[0];
		const cell2 = screen.queryAllByRole("cell")[1];
		const cell3 = screen.queryAllByRole("cell")[2];
		const cell4 = screen.queryAllByRole("cell")[3];
		const cell5 = screen.queryAllByRole("cell")[4];

		const cell6 = screen.queryAllByRole("cell")[5];
		expect(screen.queryByText("ADD LAYER ID")).toBeNull();
		expect(screen.queryByText("DELETE LAYER ID")).toBeNull();
		expect(screen.queryByText("ADD LAYER NO")).toBeNull();
		expect(screen.queryByText("DELETE LAYER NO")).toBeNull();
		expect(cell1.getAttribute("Editble")).toBeNull();
		expect(cell2.getAttribute("Editble")).toBeNull();
		expect(cell3.getAttribute("Editble")).toBeNull();
		expect(cell4.getAttribute("Editble")).toBeNull();
		expect(cell5.getAttribute("Editble")).toBeNull();
		expect(cell6.getAttribute("Editble")).toBeNull();

		expect(useDesignLayersSpy).toBeCalledTimes(1);
	});
	test("DesignLayerDataGrid 1件描画 disabled: true", async () => {
		const useDesignLayersSpy = vi.spyOn(useDesignLayers, "useDesignLayers");
		const designLayers: FlatDesignLayer[] = genrateTestDataList(1);
		const deletableLayerID: boolean = false;
		const addableLayerNo: boolean = false;
		const deletableLayerNo: boolean = false;
		const setSelectedRow = vi.fn();
		const addLayer = vi.fn();
		const addLayerNo = vi.fn();
		const removeLayer = vi.fn();
		const removeLayerNo = vi.fn();
		const updateRow = vi.fn();

		useDesignLayersSpy.mockReturnValue({
			designLayers,
			deletableLayerID,
			addableLayerNo,
			deletableLayerNo,
			setSelectedRow,
			addLayer,
			addLayerNo,
			removeLayer,
			removeLayerNo,
			updateRow,
		});

		render(<DesignLayerDataGrid disabled />);
		const cell1 = screen.queryAllByRole("cell")[0];
		const cell2 = screen.queryAllByRole("cell")[1];
		const cell3 = screen.queryAllByRole("cell")[2];
		const cell4 = screen.queryAllByRole("cell")[3];
		const cell5 = screen.queryAllByRole("cell")[4];

		const cell6 = screen.queryAllByRole("cell")[5];
		expect(screen.queryByText("ADD LAYER ID")).not.toBeNull();
		expect(screen.queryByText("DELETE LAYER ID")).not.toBeNull();
		expect(screen.queryByText("ADD LAYER NO")).not.toBeNull();
		expect(screen.queryByText("DELETE LAYER NO")).not.toBeNull();
		expect(cell1.getAttribute("Editble")).toBeNull();
		expect(cell2.getAttribute("Editble")).toBeNull();
		expect(cell3.getAttribute("Editble")).toBeNull();
		expect(cell4.getAttribute("Editble")).toBeNull();
		expect(cell5.getAttribute("Editble")).toBeNull();
		expect(cell6.getAttribute("Editble")).toBeNull();

		expect(useDesignLayersSpy).toBeCalledTimes(1);
	});

	test("DesignLayerDataGrid isTestRun: true 時、Filter Dilation X/Y が編集可能", async () => {
		const useDesignLayersSpy = vi.spyOn(useDesignLayers, "useDesignLayers");
		const designLayers: FlatDesignLayer[] = genrateTestDataList(1);
		const deletableLayerID = false;
		const addableLayerNo = false;
		const deletableLayerNo = false;
		const setSelectedRow = vi.fn();
		const addLayer = vi.fn();
		const addLayerNo = vi.fn();
		const removeLayer = vi.fn();
		const removeLayerNo = vi.fn();
		const updateRow = vi.fn();

		useDesignLayersSpy.mockReturnValue({
			designLayers,
			deletableLayerID,
			addableLayerNo,
			deletableLayerNo,
			setSelectedRow,
			addLayer,
			addLayerNo,
			removeLayer,
			removeLayerNo,
			updateRow,
		});

		render(<DesignLayerDataGrid isTestRun />);
		const user = userEvent.setup();

		const cells = screen.queryAllByRole("cell");

		// Filter Dilation X をダブルクリック - 編集可能であることを確認
		const filterDilationXCell = cells[6];
		await user.dblClick(filterDilationXCell);

		// 入力フィールドが表示されることを確認
		const filterXInput = screen.queryByDisplayValue("1");
		expect(filterXInput).not.toBeNull();

		// 編集をキャンセル（Escapeキー）
		if (filterXInput) {
			await user.keyboard("{Escape}");
		}

		// Filter Dilation Y をダブルクリック - 編集可能であることを確認
		const filterDilationYCell = cells[7];
		await user.dblClick(filterDilationYCell);

		const filterYInput = screen.queryByDisplayValue("1");
		expect(filterYInput).not.toBeNull();

		if (filterYInput) {
			await user.keyboard("{Escape}");
		}

		expect(useDesignLayersSpy).toBeCalledTimes(1);
	});

	test("DesignLayerDataGrid ADD LAYER IDボタン操作", async () => {
		const useDesignLayersSpy = vi.spyOn(useDesignLayers, "useDesignLayers");
		const designLayers: FlatDesignLayer[] = genrateTestDataList(2);
		const deletableLayerID: boolean = false;
		const addableLayerNo: boolean = false;
		const deletableLayerNo: boolean = false;
		const setSelectedRow = vi.fn();
		const addLayer = vi.fn();
		const addLayerNo = vi.fn();
		const removeLayer = vi.fn();
		const removeLayerNo = vi.fn();
		const updateRow = vi.fn();

		useDesignLayersSpy.mockReturnValue({
			designLayers,
			deletableLayerID,
			addableLayerNo,
			deletableLayerNo,
			setSelectedRow,
			addLayer,
			addLayerNo,
			removeLayer,
			removeLayerNo,
			updateRow,
		});

		render(<DesignLayerDataGrid />);
		expect(screen.queryByText("1,001")).not.toBeNull();
		expect(screen.queryByText("1,002")).not.toBeNull();
		expect(useDesignLayersSpy).toBeCalledTimes(1);

		const addLayerIdButton = screen.getByText("ADD LAYER ID");
		const user = userEvent.setup();
		await user.click(addLayerIdButton);

		expect(addLayer).toBeCalled();
	});

	test("DesignLayerDataGrid DELETE LAYER IDボタン操作", async () => {
		const useDesignLayersSpy = vi.spyOn(useDesignLayers, "useDesignLayers");
		const designLayers: FlatDesignLayer[] = genrateTestDataList(2);
		const deletableLayerID: boolean = true;
		const addableLayerNo: boolean = false;
		const deletableLayerNo: boolean = false;
		const setSelectedRow = vi.fn();
		const addLayer = vi.fn();
		const addLayerNo = vi.fn();
		const removeLayer = vi.fn();
		const removeLayerNo = vi.fn();
		const updateRow = vi.fn();

		useDesignLayersSpy.mockReturnValue({
			designLayers,
			deletableLayerID,
			addableLayerNo,
			deletableLayerNo,
			setSelectedRow,
			addLayer,
			addLayerNo,
			removeLayer,
			removeLayerNo,
			updateRow,
		});

		render(<DesignLayerDataGrid />);
		expect(screen.queryByText("1,001")).not.toBeNull();
		expect(screen.queryByText("1,002")).not.toBeNull();
		expect(useDesignLayersSpy).toBeCalledTimes(1);

		const deleteLayerIdButton = screen.getByText("DELETE LAYER ID");
		const user = userEvent.setup();
		await user.click(deleteLayerIdButton);
		expect(removeLayer).toBeCalled();
	});

	test("DesignLayerDataGrid ADD LAYER NOボタン操作", async () => {
		const useDesignLayersSpy = vi.spyOn(useDesignLayers, "useDesignLayers");
		const designLayers: FlatDesignLayer[] = genrateTestDataList(2);
		const deletableLayerID: boolean = false;
		const addableLayerNo: boolean = true;
		const deletableLayerNo: boolean = false;
		const setSelectedRow = vi.fn();
		const addLayer = vi.fn();
		const addLayerNo = vi.fn();
		const removeLayer = vi.fn();
		const removeLayerNo = vi.fn();
		const updateRow = vi.fn();

		useDesignLayersSpy.mockReturnValue({
			designLayers,
			deletableLayerID,
			addableLayerNo,
			deletableLayerNo,
			setSelectedRow,
			addLayer,
			addLayerNo,
			removeLayer,
			removeLayerNo,
			updateRow,
		});

		render(<DesignLayerDataGrid />);
		expect(screen.queryByText("1,001")).not.toBeNull();
		expect(screen.queryByText("1,002")).not.toBeNull();
		expect(useDesignLayersSpy).toBeCalledTimes(1);

		const addLayerNoBtton = screen.getByText("ADD LAYER NO");
		const user = userEvent.setup();
		await user.click(addLayerNoBtton);
		expect(addLayerNo).toBeCalled();
	});

	test("DesignLayerDataGrid DELETE LAYER NOボタン操作", async () => {
		const useDesignLayersSpy = vi.spyOn(useDesignLayers, "useDesignLayers");
		const designLayers: FlatDesignLayer[] = genrateTestDataList(2);
		const deletableLayerID: boolean = false;
		const addableLayerNo: boolean = false;
		const deletableLayerNo: boolean = true;
		const setSelectedRow = vi.fn();
		const addLayer = vi.fn();
		const addLayerNo = vi.fn();
		const removeLayer = vi.fn();
		const removeLayerNo = vi.fn();
		const updateRow = vi.fn();

		useDesignLayersSpy.mockReturnValue({
			designLayers,
			deletableLayerID,
			addableLayerNo,
			deletableLayerNo,
			setSelectedRow,
			addLayer,
			addLayerNo,
			removeLayer,
			removeLayerNo,
			updateRow,
		});

		render(<DesignLayerDataGrid />);
		expect(screen.queryByText("1,001")).not.toBeNull();
		expect(screen.queryByText("1,002")).not.toBeNull();
		expect(useDesignLayersSpy).toBeCalledTimes(1);

		const deleteLayerNoBtton = screen.getByText("DELETE LAYER NO");
		const user = userEvent.setup();
		await user.click(deleteLayerNoBtton);
		expect(removeLayerNo).toBeCalled();
	});

	test("DesignLayerDataGrid disabled: false 時、行選択が有効", async () => {
		const useDesignLayersSpy = vi.spyOn(useDesignLayers, "useDesignLayers");
		const designLayers: FlatDesignLayer[] = genrateTestDataList(2);
		const deletableLayerID: boolean = false;
		const addableLayerNo: boolean = false;
		const deletableLayerNo: boolean = false;
		const setSelectedRow = vi.fn();
		const addLayer = vi.fn();
		const addLayerNo = vi.fn();
		const removeLayer = vi.fn();
		const removeLayerNo = vi.fn();
		const updateRow = vi.fn();

		useDesignLayersSpy.mockReturnValue({
			designLayers,
			deletableLayerID,
			addableLayerNo,
			deletableLayerNo,
			setSelectedRow,
			addLayer,
			addLayerNo,
			removeLayer,
			removeLayerNo,
			updateRow,
		});

		render(<DesignLayerDataGrid />);
		expect(screen.queryByText("1,001")).not.toBeNull();
		expect(screen.queryByText("1,002")).not.toBeNull();
		expect(useDesignLayersSpy).toBeCalledTimes(1);

		const selectRow = screen.getByText("1,002");
		const user = userEvent.setup();
		await user.click(selectRow);
		expect(setSelectedRow).toBeCalledWith(2);
	});

	test("DesignLayerDataGrid disabled: true 時、行選択が無効", async () => {
		const useDesignLayersSpy = vi.spyOn(useDesignLayers, "useDesignLayers");
		const designLayers: FlatDesignLayer[] = genrateTestDataList(2);
		const deletableLayerID = false;
		const addableLayerNo = false;
		const deletableLayerNo = false;
		const setSelectedRow = vi.fn();
		const addLayer = vi.fn();
		const addLayerNo = vi.fn();
		const removeLayer = vi.fn();
		const removeLayerNo = vi.fn();
		const updateRow = vi.fn();

		useDesignLayersSpy.mockReturnValue({
			designLayers,
			deletableLayerID,
			addableLayerNo,
			deletableLayerNo,
			setSelectedRow,
			addLayer,
			addLayerNo,
			removeLayer,
			removeLayerNo,
			updateRow,
		});

		render(<DesignLayerDataGrid disabled />);
		expect(screen.queryByText("1,001")).not.toBeNull();
		expect(screen.queryByText("1,002")).not.toBeNull();
		expect(useDesignLayersSpy).toBeCalledTimes(1);

		const selectRow = screen.getByText("1,002");
		const user = userEvent.setup();
		await user.click(selectRow);

		// setSelectedRow が呼ばれないことを確認
		expect(setSelectedRow).not.toBeCalled();
		expect(setSelectedRow).toBeCalledTimes(0);
	});
});
