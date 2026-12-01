import { cleanup, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import { ReductionRatioSelect } from "~/features/recipe/components/matching";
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

describe("ReductionRatioSelect", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("ラベル'Reduction Ratio'が正しく表示されること", () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<ReductionRatioSelect />);

		// Assert: ラベルが表示されることを検証
		expect(screen.getByText("Reduction Ratio")).toBeDefined();
	});

	test("useMatchingParamが呼ばれることを検証", () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<ReductionRatioSelect />);

		// Assert: useMatchingParamが呼ばれることを検証
		expect(useMatchingParamSpy).toHaveBeenCalledTimes(1);
	});

	test("reductionRatioが'1/1'の場合は'1/1'が選択されていること", () => {
		// Arrange: reductionRatio を設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			reductionRatio: "1/1" as ReductionRatio,
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<ReductionRatioSelect />);

		// Assert: 正しい値が選択されていることを検証
		expect(screen.getByDisplayValue("1/1")).toBeDefined();
	});

	test("reductionRatioが'1/2'の場合は'1/2'が選択されていること", () => {
		// Arrange: reductionRatio を設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			reductionRatio: "1/2" as ReductionRatio,
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<ReductionRatioSelect />);

		// Assert: 正しい値が選択されていることを検証
		expect(screen.getByDisplayValue("1/2")).toBeDefined();
	});

	test("reductionRatioがundefinedの場合、表示用spanのテキストがゼロ幅スペース（\u200B）であること", () => {
		// Arrange: reductionRatio を undefined に設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			reductionRatio: undefined,
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<ReductionRatioSelect />);

		// Assert: コンポーネントが正常に描画されることを検証
		expect(screen.getByText("Reduction Ratio")).toBeDefined();

		// Assert: セレクトボックスの表示用 span のテキストがゼロ幅スペース（\u200B）であることを検証
		const displaySpan = document.querySelector(".MuiSelect-select");
		expect(displaySpan).not.toBeNull();
		expect(displaySpan?.textContent).toBe("\u200B");
	});

	test("セレクトボックスを開くと全ての選択肢が表示されること", async () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);
		const user = userEvent.setup();
		render(<ReductionRatioSelect />);

		// Act: セレクトボックスを開く
		const select = screen.getByRole("button", { name: "1/1" });
		await user.click(select);

		// Assert: 全ての選択肢が表示されることを検証
		const options = screen.getAllByRole("option");
		expect(options).toHaveLength(2);
		expect(options.map((opt) => opt.textContent)).toEqual(["1/1", "1/2"]);
	});

	test("選択肢を変更するとsetReductionRatioが正しい値で呼ばれること", async () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		const user = userEvent.setup();
		const setReductionRatio = vi.fn();
		useSetMatchingParamSpy.mockReturnValue({
			...defaultSetMatchingParam,
			setReductionRatio,
		});
		render(<ReductionRatioSelect />);

		// Act: セレクトボックスを操作して'1/2'を選択
		const select = screen.getByRole("button", { name: "1/1" });
		await user.click(select);
		await user.click(screen.getByRole("option", { name: "1/2" }));

		// Assert: setReductionRatioが'1/2'で呼ばれることを検証
		expect(setReductionRatio).toHaveBeenCalledTimes(1);
		expect(setReductionRatio).toHaveBeenCalledWith("1/2");
	});

	test("disabled=falseかつdisabledImitation()=falseの場合はセレクトボックスが有効化されること", () => {
		// Arrange: disabled=false、disabledImitation()=false に設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<ReductionRatioSelect disabled={false} />);

		// Assert: セレクトボックスが有効化されていることを検証
		const select = screen.getByRole("button", { name: "1/1" });
		expect(select.getAttribute("aria-disabled")).not.toBe("true");
	});

	test("disabled=falseでもdisabledImitation()=trueの場合はセレクトボックスが無効化されること", () => {
		// Arrange: disabled=false だが disabledImitation()=true
		const disabledImitation = vi.fn().mockReturnValue(true);
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			disabledImitation,
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<ReductionRatioSelect disabled={false} />);

		// Assert: セレクトボックスが無効化されていることを検証
		const select = screen.getByRole("button", { name: "1/1" });
		expect(select.getAttribute("aria-disabled")).toBe("true");
	});

	test("disabled=trueかつdisabledImitation()=falseの場合はセレクトボックスが無効化されること", () => {
		// Arrange: disabled=true、disabledImitation()=false に設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<ReductionRatioSelect disabled={true} />);

		// Assert: セレクトボックスが無効化されていることを検証
		const select = screen.getByRole("button", { name: "1/1" });
		expect(select.getAttribute("aria-disabled")).toBe("true");
	});

	test("disabled=trueかつdisabledImitation()=trueの場合はセレクトボックスが無効化されること", () => {
		// Arrange: disabled=true、disabledImitation()=true に設定
		const disabledImitation = vi.fn().mockReturnValue(true);
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			disabledImitation,
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<ReductionRatioSelect disabled={true} />);

		// Assert: セレクトボックスが無効化されていることを検証
		const select = screen.getByRole("button", { name: "1/1" });
		expect(select.getAttribute("aria-disabled")).toBe("true");
	});
});
