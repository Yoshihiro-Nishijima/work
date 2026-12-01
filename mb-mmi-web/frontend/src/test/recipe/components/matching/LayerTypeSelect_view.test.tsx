import { cleanup, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import { LayerTypeSelect } from "~/features/recipe/components/matching";
import * as useImportedParam from "~/features/recipe/hooks";
import * as useMatchingParam from "~/features/recipe/hooks/useMatchingParam";
import type {
	AlignmentMode,
	ErosionMitigation,
	LayerType,
	MatchingArea,
	MatchingLayerType,
	MatchingMethod,
	ReductionRatio,
} from "~/features/recipe/types";

const defaultMatchingParam = {
	layerType: "All" as MatchingLayerType,
	searchArea: 0,
	matchingArea: "Original" as MatchingArea,
	matchingMethod: "Unique Plane" as MatchingMethod,
	erosionMitigation: "Off" as ErosionMitigation,
	alignmentMode: "Auto" as AlignmentMode,
	reductionRatio: "1/1" as ReductionRatio,
	disabledImitation: vi.fn().mockReturnValue(false),
	searchAreaRange: [2, 96] as [number, number],
};

const defaultSetMatchingParam = {
	setMatchingParam: vi.fn(),
	setLayerType: vi.fn(),
	setSearchArea: vi.fn(),
	setMatchingArea: vi.fn(),
	setMatchingMethod: vi.fn(),
	setErosionMitigation: vi.fn(),
	setAlignmentMode: vi.fn(),
	setReductionRatio: vi.fn(),
};

const defaultImportedParam = {
	designLayers: [],
	designLayerIDs: [],
	designLayerTypes: ["Target", "Lower", "Lower2", "Reference"] as LayerType[],
	setDesignData: vi.fn(),
	setCellName: vi.fn(),
	setOffsetX: vi.fn(),
	setOffsetY: vi.fn(),
	setDesignLayers: vi.fn(),
};

const useMatchingParamSpy = vi.spyOn(useMatchingParam, "useMatchingParam");
const useSetMatchingParamSpy = vi.spyOn(
	useMatchingParam,
	"useSetMatchingParam",
);
const useImportedParamSpy = vi.spyOn(useImportedParam, "useImportedParam");

describe("LayerTypeSelect", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("ラベル'Layer Type'が正しく表示されること", () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);
		useImportedParamSpy.mockReturnValue(defaultImportedParam);

		// Act: コンポーネントを描画
		render(<LayerTypeSelect />);

		// Assert: ラベルが表示されることを検証
		expect(screen.getByText("Layer Type")).not.toBeNull();
	});

	test("useMatchingParamが呼ばれることを検証", () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);
		useImportedParamSpy.mockReturnValue(defaultImportedParam);

		// Act: コンポーネントを描画
		render(<LayerTypeSelect />);

		// Assert: useMatchingParamが呼ばれることを検証
		expect(useMatchingParamSpy).toHaveBeenCalledTimes(1);
	});

	test("useImportedParamが呼ばれることを検証", () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);
		useImportedParamSpy.mockReturnValue(defaultImportedParam);

		// Act: コンポーネントを描画
		render(<LayerTypeSelect />);

		// Assert: useImportedParamが呼ばれることを検証
		expect(useImportedParamSpy).toHaveBeenCalledTimes(1);
	});

	test("layerTypeが'All'の場合は'All'が選択されていること", () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);
		useImportedParamSpy.mockReturnValue(defaultImportedParam);

		// Act: コンポーネントを描画
		render(<LayerTypeSelect />);

		// Assert: 'All'が選択されていることを検証
		expect(screen.getByDisplayValue("All")).not.toBeNull();
	});

	test("layerTypeが'Target'の場合は'Target'が選択されていること", () => {
		// Arrange: layerType を 'Target' に設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			layerType: "Target",
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);
		useImportedParamSpy.mockReturnValue(defaultImportedParam);

		// Act: コンポーネントを描画
		render(<LayerTypeSelect />);

		// Assert: 'Target'が選択されていることを検証
		expect(screen.getByDisplayValue("Target")).not.toBeNull();
	});

	test("layerTypeが'Lower'の場合は'Lower'が選択されていること", () => {
		// Arrange: layerType を 'Lower' に設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			layerType: "Lower",
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);
		useImportedParamSpy.mockReturnValue(defaultImportedParam);

		// Act: コンポーネントを描画
		render(<LayerTypeSelect />);

		// Assert: 'Lower'が選択されていることを検証
		expect(screen.getByDisplayValue("Lower")).not.toBeNull();
	});

	test("layerTypeが'Lower2'の場合は'Lower2'が選択されていること", () => {
		// Arrange: layerType を 'Lower2' に設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			layerType: "Lower2",
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);
		useImportedParamSpy.mockReturnValue(defaultImportedParam);

		// Act: コンポーネントを描画
		render(<LayerTypeSelect />);

		// Assert: 'Lower2'が選択されていることを検証
		expect(screen.getByDisplayValue("Lower2")).not.toBeNull();
	});

	test("layerTypeが'Reference'の場合は'Reference'が選択されていること", () => {
		// Arrange: layerType を 'Reference' に設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			layerType: "Reference",
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);
		useImportedParamSpy.mockReturnValue(defaultImportedParam);

		// Act: コンポーネントを描画
		render(<LayerTypeSelect />);

		// Assert: 'Reference'が選択されていることを検証
		expect(screen.getByDisplayValue("Reference")).not.toBeNull();
	});

	test("layerTypeが'All'でないかつdesignLayerTypesに含まれない場合、'All'が表示されること", () => {
		// Arrange: layerType を 'Lower' に、designLayerTypes には 'Lower' を含めない
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			layerType: "Lower",
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);
		useImportedParamSpy.mockReturnValue({
			...defaultImportedParam,
			designLayerTypes: ["Target"] as LayerType[],
		});

		// Act: コンポーネントを描画
		render(<LayerTypeSelect />);

		// Assert: コンポーネントが正常に描画されることを検証
		expect(screen.getByText("Layer Type")).not.toBeNull();

		// Assert: セレクトボックスの表示用 span のテキストが 'All' であることを検証
		const displaySpan = document.querySelector(".MuiSelect-select");
		expect(displaySpan).not.toBeNull();
		expect(displaySpan?.textContent).toBe("All");
	});

	test("designLayerTypesに基づいて選択肢が表示されること", async () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);
		useImportedParamSpy.mockReturnValue({
			...defaultImportedParam,
			designLayerTypes: ["Target", "Lower"] as LayerType[],
		});
		const user = userEvent.setup();
		render(<LayerTypeSelect />);

		// Act: セレクトボックスを開く
		const select = screen.getByRole("button", { name: "All" });
		await user.click(select);

		// Assert: "All"と設定した選択肢のみ表示されることを検証
		const options = screen.getAllByRole("option");
		expect(options).toHaveLength(3);
		expect(options.map((opt) => opt.textContent)).toEqual([
			"All",
			"Target",
			"Lower",
		]);
	});

	test("designLayerTypesが空の場合は'All'のみが選択肢として表示されること", async () => {
		// Arrange: designLayerTypes を空配列に設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);
		useImportedParamSpy.mockReturnValue({
			...defaultImportedParam,
			designLayerTypes: [],
		});
		const user = userEvent.setup();
		render(<LayerTypeSelect />);

		// Act: セレクトボックスを開く
		const select = screen.getByRole("button", { name: "All" });
		await user.click(select);

		// Assert: 'All'のみが表示されることを検証
		const options = screen.getAllByRole("option");
		expect(options).toHaveLength(1);
		expect(options.map((opt) => opt.textContent)).toEqual(["All"]);
	});

	test("designLayerTypesに全ての選択肢が指定されている場合は全て選択肢として表示されること", async () => {
		// Arrange: designLayerTypes に複数のレイヤーを設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);
		useImportedParamSpy.mockReturnValue(defaultImportedParam);
		const user = userEvent.setup();
		render(<LayerTypeSelect />);

		// Act: セレクトボックスを開く
		const select = screen.getByRole("button", { name: "All" });
		await user.click(select);

		// Assert: 全ての選択肢が表示されることを検証
		const options = screen.getAllByRole("option");
		expect(options).toHaveLength(5);
		expect(options.map((opt) => opt.textContent)).toEqual([
			"All",
			"Target",
			"Lower",
			"Lower2",
			"Reference",
		]);
	});

	test("選択肢を変更するとsetLayerTypeが正しい値で呼ばれること", async () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useImportedParamSpy.mockReturnValue(defaultImportedParam);
		const user = userEvent.setup();
		const setLayerType = vi.fn();
		useSetMatchingParamSpy.mockReturnValue({
			...defaultSetMatchingParam,
			setLayerType,
		});
		render(<LayerTypeSelect />);

		// Act: セレクトボックスを操作して'Target'を選択
		const select = screen.getByRole("button", { name: "All" });
		await user.click(select);
		await user.click(screen.getByRole("option", { name: "Target" }));

		// Assert: setLayerTypeが'Target'で呼ばれることを検証
		expect(setLayerType).toHaveBeenCalledTimes(1);
		expect(setLayerType).toHaveBeenCalledWith("Target");
	});

	test("disabled=falseの場合はセレクトボックスが有効化されること", () => {
		// Arrange: disabled=false に設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);
		useImportedParamSpy.mockReturnValue(defaultImportedParam);

		// Act: コンポーネントを描画
		render(<LayerTypeSelect disabled={false} />);

		// Assert: セレクトボックスが有効化されていることを検証
		const select = screen.getByRole("button", { name: "All" });
		expect(select.getAttribute("aria-disabled")).not.toBe("true");
	});

	test("disabled=trueの場合はセレクトボックスが無効化されること", () => {
		// Arrange: disabled=true に設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);
		useImportedParamSpy.mockReturnValue(defaultImportedParam);

		// Act: コンポーネントを描画
		render(<LayerTypeSelect disabled={true} />);

		// Assert: セレクトボックスが無効化されていることを検証
		const select = screen.getByRole("button", { name: "All" });
		expect(select.getAttribute("aria-disabled")).toBe("true");
	});
});
