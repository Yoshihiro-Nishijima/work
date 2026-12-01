import { cleanup, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import { SearchArea } from "~/features/recipe/components/matching";
import * as useMatchingParam from "~/features/recipe/hooks/useMatchingParam";
import type {
	AlignmentMode,
	ErosionMitigation,
	MatchingArea,
	MatchingLayerType,
	MatchingMethod,
	ReductionRatio,
} from "~/features/recipe/types";

const defaultMatchingParam = {
	layerType: "Target" as MatchingLayerType,
	searchArea: 50,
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

const useMatchingParamSpy = vi.spyOn(useMatchingParam, "useMatchingParam");
const useSetMatchingParamSpy = vi.spyOn(
	useMatchingParam,
	"useSetMatchingParam",
);

describe("SearchArea", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("ラベル'Search Area'が正しく表示されること", () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<SearchArea />);

		// Assert: ラベルが表示されることを検証
		expect(screen.getByText("Search Area")).toBeDefined();
	});

	test("useMatchingParamが呼ばれることを検証", () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<SearchArea />);

		// Assert: useMatchingParamが呼ばれることを検証
		expect(useMatchingParamSpy).toHaveBeenCalledTimes(1);
	});

	test("searchAreaが2(最小値)の場合は'2'が表示されること", () => {
		// Arrange: searchArea を設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			searchArea: 2,
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<SearchArea />);

		// Assert: 正しい値が表示されることを検証
		const input = screen.getByDisplayValue("2");
		expect(input).toBeDefined();
		expect(input.getAttribute("min")).toBe("2");
		expect(input.getAttribute("max")).toBe("96");
	});

	test("searchAreaが50(範囲内の値)の場合は'50'が表示されること", () => {
		// Arrange: searchArea を設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			searchArea: 50,
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<SearchArea />);

		// Assert: 正しい値が表示されることを検証
		const input = screen.getByDisplayValue("50");
		expect(input).toBeDefined();
		expect(input.getAttribute("min")).toBe("2");
		expect(input.getAttribute("max")).toBe("96");
	});

	test("searchAreaが96(最大値)の場合は'96'が表示されること", () => {
		// Arrange: searchArea を設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			searchArea: 96,
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<SearchArea />);

		// Assert: 正しい値が表示されることを検証
		const input = screen.getByDisplayValue("96");
		expect(input).toBeDefined();
		expect(input.getAttribute("min")).toBe("2");
		expect(input.getAttribute("max")).toBe("96");
	});

	test("searchAreaが範囲外(最大値超過)の場合は最大値に自動補正されること", () => {
		// Arrange: searchArea を最大値を超える値に設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			searchArea: 97,
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<SearchArea />);

		// Assert: 最大値96が表示されることを検証
		const input = screen.getByDisplayValue("96");
		expect(input).toBeDefined();
		expect(input.getAttribute("max")).toBe("96");
	});

	test("searchAreaが範囲外(最小値未満)の場合は最小値に自動補正されること", () => {
		// Arrange: searchArea を最小値未満に設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			searchArea: 1,
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<SearchArea />);

		// Assert: 最小値2が表示されることを検証
		const input = screen.getByDisplayValue("2");
		expect(input).toBeDefined();
		expect(input.getAttribute("min")).toBe("2");
	});

	test("数値を入力するとsetSearchAreaが呼ばれること", async () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		const user = userEvent.setup();
		const setSearchArea = vi.fn();
		useSetMatchingParamSpy.mockReturnValue({
			...defaultSetMatchingParam,
			setSearchArea,
		});
		render(<SearchArea />);

		// Act: 入力フィールドに値を入力
		const input = screen.getByDisplayValue("50");
		await user.clear(input);
		await user.type(input, "75");

		// Assert: setSearchAreaが75で呼ばれることを検証
		expect(setSearchArea).toHaveBeenCalled();
		expect(setSearchArea).toHaveBeenLastCalledWith(75);
	});

	test("searchAreaRangeが異なる範囲の場合も正しく動作すること", () => {
		// Arrange: 異なる範囲を設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			searchArea: 25,
			searchAreaRange: [10, 50] as [number, number],
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<SearchArea />);

		// Assert: 正しい範囲が設定されることを検証
		const input = screen.getByDisplayValue("25");
		expect(input).toBeDefined();
		expect(input.getAttribute("min")).toBe("10");
		expect(input.getAttribute("max")).toBe("50");
	});

	test("disabled=falseの場合は入力フィールドが有効化されること", () => {
		// Arrange: disabled=false に設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<SearchArea disabled={false} />);

		// Assert: 入力フィールドが有効化されていることを検証
		const input = screen.getByDisplayValue("50");
		expect(input.hasAttribute("disabled")).toBe(false);
	});

	test("disabled=trueの場合は入力フィールドが無効化されること", () => {
		// Arrange: disabled=true に設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<SearchArea disabled={true} />);

		// Assert: 入力フィールドが無効化されていることを検証
		const input = screen.getByDisplayValue("50");
		expect(input.hasAttribute("disabled")).toBe(true);
	});
});
