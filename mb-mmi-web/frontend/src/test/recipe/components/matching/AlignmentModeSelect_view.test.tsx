import { cleanup, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import { AlignmentModeSelect } from "~/features/recipe/components/matching";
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

describe("AlignmentModeSelect", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("ラベル'Alignment Mode'が正しく表示されること", () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<AlignmentModeSelect />);

		// Assert: ラベルが表示されることを検証
		expect(screen.getByText("Alignment Mode")).not.toBeNull();
	});

	test("useMatchingParamが呼ばれることを検証", () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<AlignmentModeSelect />);

		// Assert: useMatchingParamが呼ばれることを検証
		expect(useMatchingParamSpy).toHaveBeenCalledTimes(1);
	});

	test("alignmentModeが'Auto'の場合は'Auto'が選択されていること", () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<AlignmentModeSelect />);

		// Assert: 'Auto'が選択されていることを検証
		expect(screen.getByDisplayValue("Auto")).not.toBeNull();
	});

	test("alignmentModeが'Edge-based'の場合は'Edge-based'が選択されていること", () => {
		// Arrange: alignmentMode を 'Edge-based' に設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			alignmentMode: "Edge-based",
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<AlignmentModeSelect />);

		// Assert: 'Edge-based'が選択されていることを検証
		expect(screen.getByDisplayValue("Edge-based")).not.toBeNull();
	});

	test("alignmentModeが'Contrast-based'の場合は'Contrast-based'が選択されていること", () => {
		// Arrange: alignmentMode を 'Contrast-based' に設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			alignmentMode: "Contrast-based",
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<AlignmentModeSelect />);

		// Assert: 'Contrast-based'が選択されていることを検証
		expect(screen.getByDisplayValue("Contrast-based")).not.toBeNull();
	});

	test("alignmentModeがundefinedの場合は空文字が表示されること", () => {
		// Arrange: alignmentMode を undefined に設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			alignmentMode: undefined,
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<AlignmentModeSelect />);

		// Assert: 空文字が表示されることを検証
		expect(screen.getByDisplayValue("")).not.toBeNull();
	});

	test("セレクトボックスを開くと全ての選択肢が表示されること", async () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);
		const user = userEvent.setup();
		render(<AlignmentModeSelect />);

		// Act: セレクトボックスを開く
		const select = screen.getByRole("button", { name: "Auto" });
		await user.click(select);

		// Assert: 全ての選択肢が表示されることを検証
		expect(screen.getByRole("option", { name: "Auto" })).toBeDefined();
		expect(screen.getByRole("option", { name: "Edge-based" })).toBeDefined();
		expect(
			screen.getByRole("option", { name: "Contrast-based" }),
		).toBeDefined();
	});

	test("選択肢を変更するとsetAlignmentModeが正しい値で呼ばれること", async () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		const user = userEvent.setup();
		const setAlignmentMode = vi.fn();
		useSetMatchingParamSpy.mockReturnValue({
			...defaultSetMatchingParam,
			setAlignmentMode,
		});
		render(<AlignmentModeSelect />);

		// Act: セレクトボックスを操作して'Edge-based'を選択
		const select = screen.getByRole("button", { name: "Auto" });
		await user.click(select);
		await user.click(screen.getByRole("option", { name: "Edge-based" }));

		// Assert: setAlignmentModeが'Edge-based'で呼ばれることを検証
		expect(setAlignmentMode).toHaveBeenCalledTimes(1);
		expect(setAlignmentMode).toHaveBeenCalledWith("Edge-based");
	});

	test("disabled=falseかつdisabledImitation()=falseの場合はセレクトボックスが有効化されること", () => {
		// Arrange: disabled=false かつ disabledImitation()=false に設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<AlignmentModeSelect disabled={false} />);

		// Assert: セレクトボックスが有効化されていることを検証
		const select = screen.getByDisplayValue("Auto") as HTMLSelectElement;
		expect(select.disabled).toBe(false);
	});

	test("disabled=falseでもdisabledImitation()=trueの場合はセレクトボックスが無効化されること", () => {
		// Arrange: disabled=false だが disabledImitation()=true に設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			disabledImitation: vi.fn().mockReturnValue(true),
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<AlignmentModeSelect disabled={false} />);

		// Assert: セレクトボックスが無効化されていることを検証
		const select = screen.getByDisplayValue("Auto") as HTMLSelectElement;
		expect(select.disabled).toBe(true);
	});

	test("disabled=trueかつdisabledImitation()=falseの場合はセレクトボックスが無効化されること", () => {
		// Arrange: disabled=true かつ disabledImitation()=false に設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<AlignmentModeSelect disabled={true} />);

		// Assert: セレクトボックスが無効化されていることを検証
		const select = screen.getByDisplayValue("Auto") as HTMLSelectElement;
		expect(select.disabled).toBe(true);
	});

	test("disabled=trueかつdisabledImitation()=trueの場合はセレクトボックスが無効化されること", () => {
		// Arrange: disabled=true かつ disabledImitation()=true に設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			disabledImitation: vi.fn().mockReturnValue(true),
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<AlignmentModeSelect disabled={true} />);

		// Assert: セレクトボックスが無効化されていることを検証
		const select = screen.getByDisplayValue("Auto") as HTMLSelectElement;
		expect(select.disabled).toBe(true);
	});
});
