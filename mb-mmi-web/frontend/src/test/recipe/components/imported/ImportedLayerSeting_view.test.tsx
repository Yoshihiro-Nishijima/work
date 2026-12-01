import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as LabeledFormGrid from "~/components/elements/LabeledFormGrid";
import * as ListBox from "~/components/elements/ListBox";
import * as Fieldset from "~/components/layouts";
import { ImportedLayerSetting } from "~/features/recipe/components/imported";
import * as useImportedParam from "~/features/recipe/hooks/useImportedParam";

const designData = "designTest1";
const cellName = "cellNameTest1";
const setDesignData = vi.fn();
const setCellName = vi.fn();
const defaultImportedParam = {
	designData,
	cellName,
	offsetX: 0,
	offsetY: 0,
	designLayers: [],
	designLayerIDs: [],
	designLayerTypes: [],
	setDesignData,
	setCellName,
	setOffsetX: vi.fn(),
	setOffsetY: vi.fn(),
	setDesignLayers: vi.fn(),
};
const designDataList = ["designTest1", "designTest2", "designTest3"];

const useDesignDataListSpy = vi.spyOn(useImportedParam, "useDesignDataList");
const useImportedParamSpy = vi.spyOn(useImportedParam, "useImportedParam");

const fieldsetSpy = vi.spyOn(Fieldset, "Fieldset");
const labeledFormGridSpy = vi.spyOn(LabeledFormGrid, "LabeledFormGrid");
const listBoxSpy = vi.spyOn(ListBox, "ListBox");

describe("ImportedLayerSeting Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("ImportedLayerSeting designData,cellName描画確認", async () => {
		useImportedParamSpy.mockReturnValue(defaultImportedParam);
		useDesignDataListSpy.mockReturnValue({
			designDataList,
			fetchDesignDataList: vi.fn(),
		});

		render(<ImportedLayerSetting />);
		expect(screen.queryByDisplayValue("designTest1")).not.toBeNull();
		expect(screen.queryByDisplayValue("cellNameTest1")).not.toBeNull();

		expect(useImportedParamSpy).toBeCalledTimes(1);

		const fieldset = fieldsetSpy.mock.calls[0][0];
		expect(fieldset.legend).toEqual("Layout Setting");
		const labeledFormGridDesignData = labeledFormGridSpy.mock.calls[0][0];
		expect(labeledFormGridDesignData.label).toEqual("Design Data");
		expect(labeledFormGridDesignData.labelXs).toEqual(4);
		const labeledFormGridCellName = labeledFormGridSpy.mock.calls[1][0];
		expect(labeledFormGridCellName.label).toEqual("Cell Name");
		expect(labeledFormGridCellName.labelXs).toEqual(4);
		const listBox = listBoxSpy.mock.calls[0][0];
		expect(listBox.text).toEqual(designData);
		expect(listBox.selectOptions).toEqual(designDataList);
		expect(listBox.isReadonly).toEqual(false);
	});

	test("ImportedLayerSeting designData=undefined描画確認", async () => {
		useImportedParamSpy.mockReturnValue({
			...defaultImportedParam,
			designData: undefined,
		});
		useDesignDataListSpy.mockReturnValue({
			designDataList,
			fetchDesignDataList: vi.fn(),
		});

		render(<ImportedLayerSetting />);
		expect(screen.queryByDisplayValue("designTest1")).toBeNull();
		expect(screen.queryByDisplayValue("cellNameTest1")).not.toBeNull();

		expect(useImportedParamSpy).toBeCalledTimes(1);

		const fieldset = fieldsetSpy.mock.calls[0][0];
		expect(fieldset.legend).toEqual("Layout Setting");
		const labeledFormGridDesignData = labeledFormGridSpy.mock.calls[0][0];
		expect(labeledFormGridDesignData.label).toEqual("Design Data");
		expect(labeledFormGridDesignData.labelXs).toEqual(4);
		const labeledFormGridCellName = labeledFormGridSpy.mock.calls[1][0];
		expect(labeledFormGridCellName.label).toEqual("Cell Name");
		expect(labeledFormGridCellName.labelXs).toEqual(4);
		const listBox = listBoxSpy.mock.calls[0][0];
		expect(listBox.text).toEqual("");
		expect(listBox.selectOptions).toEqual(designDataList);
		expect(listBox.isReadonly).toEqual(false);
	});

	test("ImportedLayerSeting cellName=undefined描画確認", async () => {
		useImportedParamSpy.mockReturnValue({
			...defaultImportedParam,
			cellName: undefined,
		});
		useDesignDataListSpy.mockReturnValue({
			designDataList,
			fetchDesignDataList: vi.fn(),
		});

		render(<ImportedLayerSetting />);
		expect(screen.queryByDisplayValue("designTest1")).not.toBeNull();
		expect(screen.queryByDisplayValue("cellNameTest1")).toBeNull();

		expect(useImportedParamSpy).toBeCalledTimes(1);

		const fieldset = fieldsetSpy.mock.calls[0][0];
		expect(fieldset.legend).toEqual("Layout Setting");
		const labeledFormGridDesignData = labeledFormGridSpy.mock.calls[0][0];
		expect(labeledFormGridDesignData.label).toEqual("Design Data");
		expect(labeledFormGridDesignData.labelXs).toEqual(4);
		const labeledFormGridCellName = labeledFormGridSpy.mock.calls[1][0];
		expect(labeledFormGridCellName.label).toEqual("Cell Name");
		expect(labeledFormGridCellName.labelXs).toEqual(4);
		const listBox = listBoxSpy.mock.calls[0][0];
		expect(listBox.text).toEqual(designData);
		expect(listBox.selectOptions).toEqual(designDataList);
		expect(listBox.isReadonly).toEqual(false);
	});

	test("ImportedLayerSeting isReadonly:true designData,cellName 読み取り専用描画確認", async () => {
		useImportedParamSpy.mockReturnValue(defaultImportedParam);
		useDesignDataListSpy.mockReturnValue({
			designDataList,
			fetchDesignDataList: vi.fn(),
		});

		render(<ImportedLayerSetting isReadonly />);
		expect(
			screen.queryByDisplayValue("designTest1")?.getAttribute("disabled"),
		).toBe("");
		expect(
			screen.queryByDisplayValue("cellNameTest1")?.getAttribute("disabled"),
		).toBe("");

		const fieldset = fieldsetSpy.mock.calls[0][0];
		expect(fieldset.legend).toEqual("Layout Setting");
		const labeledFormGridDesignData = labeledFormGridSpy.mock.calls[0][0];
		expect(labeledFormGridDesignData.label).toEqual("Design Data");
		expect(labeledFormGridDesignData.labelXs).toEqual(4);
		const labeledFormGridCellName = labeledFormGridSpy.mock.calls[1][0];
		expect(labeledFormGridCellName.label).toEqual("Cell Name");
		expect(labeledFormGridCellName.labelXs).toEqual(4);
		const listBox = listBoxSpy.mock.calls[0][0];
		expect(listBox.text).toEqual(designData);
		expect(listBox.selectOptions).toEqual(designDataList);
		expect(listBox.isReadonly).toEqual(true);
	});

	test("ImportedLayerSeting designDataList選択", async () => {
		useImportedParamSpy.mockReturnValue(defaultImportedParam);
		useDesignDataListSpy.mockReturnValue({
			designDataList,
			fetchDesignDataList: vi.fn(),
		});

		render(<ImportedLayerSetting />);

		// ListBoxのsetTextを呼び出して選択を確認
		const listBox = listBoxSpy.mock.calls[0][0];
		listBox.setText("designTest1");

		expect(setDesignData).toHaveBeenCalledWith("designTest1");
	});

	test("ImportedLayerSeting cellName更新(正常) 確認", async () => {
		useImportedParamSpy.mockReturnValue({
			...defaultImportedParam,
			setCellName,
		});
		useDesignDataListSpy.mockReturnValue({
			designDataList,
			fetchDesignDataList: vi.fn(),
		});

		render(<ImportedLayerSetting />);
		// 入力操作
		fireEvent.change(screen.getByRole("textbox"), {
			target: { value: "world" },
		});

		expect(setCellName).toBeCalledWith("world");
	});

	test("ImportedLayerSeting cellName更新(異常) 確認", async () => {
		useImportedParamSpy.mockReturnValue({
			...defaultImportedParam,
			setCellName,
		});
		useDesignDataListSpy.mockReturnValue({
			designDataList,
			fetchDesignDataList: vi.fn(),
		});

		render(<ImportedLayerSetting />);
		// 入力操作
		fireEvent.change(screen.getByRole("textbox"), {
			target: { value: "@" },
		});

		expect(setCellName).toBeCalledWith("@");
		expect(screen.queryByText("Is in the wrong format")).not.toBeNull();
	});

	test("ImportedLayerSeting cellName パターン属性の確認", () => {
		useImportedParamSpy.mockReturnValue(defaultImportedParam);
		useDesignDataListSpy.mockReturnValue({
			designDataList,
			fetchDesignDataList: vi.fn(),
		});

		render(<ImportedLayerSetting />);

		const textbox = screen.getByRole("textbox") as HTMLInputElement;

		// pattern属性が正しく設定されていることを確認
		expect(textbox.getAttribute("pattern")).toBe("^[a-zA-Z_0-9\\-]+$");
	});

	test("ImportedLayerSeting setdesignData設定確認", async () => {
		useImportedParamSpy.mockReturnValue(defaultImportedParam);
		useDesignDataListSpy.mockReturnValue({
			designDataList,
			fetchDesignDataList: vi.fn(),
		});

		render(<ImportedLayerSetting />);

		listBoxSpy.mock.calls[0][0].setText("designTest2");
		expect(setDesignData).toBeCalledWith("designTest2");
	});

	test("ImportedLayerSeting ListBox オープン時に fetchDesignDataList が呼ばれる", async () => {
		const fetchDesignDataList = vi.fn();
		useImportedParamSpy.mockReturnValue(defaultImportedParam);
		useDesignDataListSpy.mockReturnValue({
			designDataList,
			fetchDesignDataList,
		});

		render(<ImportedLayerSetting />);

		// ListBoxのonOpenを呼び出す
		const listBox = listBoxSpy.mock.calls[0][0];
		if (listBox.onOpen) {
			// イベントオブジェクトをモックとして渡す
			listBox.onOpen({} as React.SyntheticEvent);
		}

		expect(fetchDesignDataList).toHaveBeenCalledTimes(1);
	});
});
