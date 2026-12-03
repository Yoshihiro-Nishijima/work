import { cleanup, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import { MatchingAreaSelect } from "~/features/recipe/components/matching";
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

const useMatchingParamSpy = vi.spyOn(useMatchingParam, "useMatchingParam");
const useSetMatchingParamSpy = vi.spyOn(
	useMatchingParam,
	"useSetMatchingParam",
);

describe("MatchingAreaSelect", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("ラベル'Matching Area'が正しく表示されること", () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<MatchingAreaSelect />);

		// Assert: ラベルが表示されることを検証
		expect(screen.getByText("Matching Area")).not.toBeNull();
	});

	test("useMatchingParamが呼ばれることを検証", () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<MatchingAreaSelect />);

		// Assert: useMatchingParamが呼ばれることを検証
		expect(useMatchingParamSpy).toHaveBeenCalledTimes(1);
	});

	test("matchingAreaが'Original'の場合は'Original'が選択されていること", () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<MatchingAreaSelect />);

		// Assert: 'Original'が選択されていることを検証
		expect(screen.getByDisplayValue("Original")).not.toBeNull();
	});

	test("matchingAreaが'2048'の場合は'2048'が選択されていること", () => {
		// Arrange: matchingArea を '2048' に設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			matchingArea: "2048",
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<MatchingAreaSelect />);

		// Assert: '2048'が選択されていることを検証
		expect(screen.getByDisplayValue("2048")).not.toBeNull();
	});

	test("matchingAreaが'1024'の場合は'1024'が選択されていること", () => {
		// Arrange: matchingArea を '1024' に設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			matchingArea: "1024",
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<MatchingAreaSelect />);

		// Assert: '1024'が選択されていることを検証
		expect(screen.getByDisplayValue("1024")).not.toBeNull();
	});

	test("matchingAreaが'512'の場合は'512'が選択されていること", () => {
		// Arrange: matchingArea を '512' に設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			matchingArea: "512",
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<MatchingAreaSelect />);

		// Assert: '512'が選択されていることを検証
		expect(screen.getByDisplayValue("512")).not.toBeNull();
	});

	test("セレクトボックスを開くと全ての選択肢が表示されること", async () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);
		const user = userEvent.setup();
		render(<MatchingAreaSelect />);

		// Act: セレクトボックスを開く
		const select = screen.getByRole("button", { name: "Original" });
		await user.click(select);

		// Assert: 全ての選択肢が表示されることを検証（表示テキストで確認）
		const options = screen.getAllByRole("option");
		expect(options).toHaveLength(4);
		expect(options.map((opt) => opt.textContent)).toEqual([
			"Original",
			"2048 pixel",
			"1024 pixel",
			"512 pixel",
		]);
	});

	test("選択肢を変更するとsetMatchingAreaが正しい値で呼ばれること", async () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		const user = userEvent.setup();
		const setMatchingArea = vi.fn();
		useSetMatchingParamSpy.mockReturnValue({
			...defaultSetMatchingParam,
			setMatchingArea,
		});
		render(<MatchingAreaSelect />);

		// Act: セレクトボックスを操作して'2048 pixel'を選択
		const select = screen.getByRole("button", { name: "Original" });
		await user.click(select);
		await user.click(screen.getByRole("option", { name: "2048 pixel" }));

		// Assert: setMatchingAreaが'2048'で呼ばれることを検証
		expect(setMatchingArea).toHaveBeenCalledTimes(1);
		expect(setMatchingArea).toHaveBeenCalledWith("2048");
	});

	test("disabled=falseの場合はセレクトボックスが有効化されること", () => {
		// Arrange: disabled=false に設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<MatchingAreaSelect disabled={false} />);

		// Assert: セレクトボックスが有効化されていることを検証
		const select = screen.getByRole("button", { name: "Original" });
		expect(select.getAttribute("aria-disabled")).not.toBe("true");
	});

	test("disabled=trueの場合はセレクトボックスが無効化されること", () => {
		// Arrange: disabled=true に設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<MatchingAreaSelect disabled={true} />);

		// Assert: セレクトボックスが無効化されていることを検証
		const select = screen.getByRole("button", { name: "Original" });
		expect(select.getAttribute("aria-disabled")).toBe("true");
	});
});
