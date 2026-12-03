import { cleanup, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import { MatchingMethodSelect } from "~/features/recipe/components/matching";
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

const useMatchingParamSpy = vi.spyOn(useMatchingParam, "useMatchingParam");
const useSetMatchingParamSpy = vi.spyOn(
	useMatchingParam,
	"useSetMatchingParam",
);

describe("MatchingMethodSelect", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("ラベル'Matching Method'が正しく表示されること", () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<MatchingMethodSelect />);

		// Assert: ラベルが表示されることを検証
		expect(screen.getByText("Matching Method")).toBeDefined();
	});

	test("useMatchingParamが呼ばれることを検証", () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<MatchingMethodSelect />);

		// Assert: useMatchingParamが呼ばれることを検証
		expect(useMatchingParamSpy).toHaveBeenCalledTimes(1);
	});

	test("matchingMethodが'Unique Plane'の場合は'Unique Plane'が選択されていること", () => {
		// Arrange: matchingMethod を設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			matchingMethod: "Unique Plane" as MatchingMethod,
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<MatchingMethodSelect />);

		// Assert: 正しい値が選択されていることを検証
		expect(screen.getByDisplayValue("Unique Plane")).toBeDefined();
	});

	test("matchingMethodが'Grad-DL'の場合は'Grad-DL'が選択されていること", () => {
		// Arrange: matchingMethod を設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			matchingMethod: "Grad-DL" as MatchingMethod,
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<MatchingMethodSelect />);

		// Assert: 正しい値が選択されていることを検証
		expect(screen.getByDisplayValue("Grad-DL")).toBeDefined();
	});

	test("matchingMethodが'Imitation'の場合は'Imitation'が選択されていること", () => {
		// Arrange: matchingMethod を設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			matchingMethod: "Imitation" as MatchingMethod,
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<MatchingMethodSelect />);

		// Assert: 正しい値が選択されていることを検証
		expect(screen.getByDisplayValue("Imitation")).toBeDefined();
	});

	test("matchingMethodが'High-Density Imitation'の場合は'High-Density Imitation'が選択されていること", () => {
		// Arrange: matchingMethod を設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			matchingMethod: "High-Density Imitation" as MatchingMethod,
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<MatchingMethodSelect />);

		// Assert: 正しい値が選択されていることを検証
		expect(screen.getByDisplayValue("High-Density Imitation")).toBeDefined();
	});

	test("matchingMethodが'High-Speed Imitation'の場合は'High-Speed Imitation'が選択されていること", () => {
		// Arrange: matchingMethod を設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			matchingMethod: "High-Speed Imitation" as MatchingMethod,
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<MatchingMethodSelect />);

		// Assert: 正しい値が選択されていることを検証
		expect(screen.getByDisplayValue("High-Speed Imitation")).toBeDefined();
	});

	test("セレクトボックスを開くと全ての選択肢が表示されること", async () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);
		const user = userEvent.setup();
		render(<MatchingMethodSelect />);

		// Act: セレクトボックスを開く
		const select = screen.getByRole("button", { name: "Unique Plane" });
		await user.click(select);

		// Assert: 全ての選択肢が表示されることを検証
		const options = screen.getAllByRole("option");
		expect(options).toHaveLength(5);
		expect(options.map((opt) => opt.textContent)).toEqual([
			"Unique Plane",
			"Grad-DL",
			"Imitation",
			"High-Density Imitation",
			"High-Speed Imitation",
		]);
	});

	test("選択肢を変更するとsetMatchingMethodが正しい値で呼ばれること", async () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		const user = userEvent.setup();
		const setMatchingMethod = vi.fn();
		useSetMatchingParamSpy.mockReturnValue({
			...defaultSetMatchingParam,
			setMatchingMethod,
		});
		render(<MatchingMethodSelect />);

		// Act: セレクトボックスを操作して'Grad-DL'を選択
		const select = screen.getByRole("button", { name: "Unique Plane" });
		await user.click(select);
		await user.click(screen.getByRole("option", { name: "Grad-DL" }));

		// Assert: setMatchingMethodが'Grad-DL'で呼ばれることを検証
		expect(setMatchingMethod).toHaveBeenCalledTimes(1);
		expect(setMatchingMethod).toHaveBeenCalledWith("Grad-DL");
	});

	test("disabled=falseの場合はセレクトボックスが有効化されること", () => {
		// Arrange: disabled=false に設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<MatchingMethodSelect disabled={false} />);

		// Assert: セレクトボックスが有効化されていることを検証
		const select = screen.getByRole("button", { name: "Unique Plane" });
		expect(select.getAttribute("aria-disabled")).not.toBe("true");
	});

	test("disabled=trueの場合はセレクトボックスが無効化されること", () => {
		// Arrange: disabled=true に設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<MatchingMethodSelect disabled={true} />);

		// Assert: セレクトボックスが無効化されていることを検証
		const select = screen.getByRole("button", { name: "Unique Plane" });
		expect(select.getAttribute("aria-disabled")).toBe("true");
	});
});
