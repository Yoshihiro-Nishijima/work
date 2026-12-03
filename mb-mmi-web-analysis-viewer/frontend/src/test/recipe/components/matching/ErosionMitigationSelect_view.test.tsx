import { cleanup, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import { ErosionMitigationSelect } from "~/features/recipe/components/matching";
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

describe("ErosionMitigationSelect", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("ラベル'Erosion Mitigation'が正しく表示されること", () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<ErosionMitigationSelect />);

		// Assert: ラベルが表示されることを検証
		expect(screen.getByText("Erosion Mitigation")).not.toBeNull();
	});

	test("useMatchingParamが呼ばれることを検証", () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<ErosionMitigationSelect />);

		// Assert: useMatchingParamが呼ばれることを検証
		expect(useMatchingParamSpy).toHaveBeenCalledTimes(1);
	});

	test("erosionMitigationが'Off'の場合は'Off'が選択されていること", () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<ErosionMitigationSelect />);

		// Assert: 'Off'が選択されていることを検証
		expect(screen.getByDisplayValue("Off")).not.toBeNull();
	});

	test("erosionMitigationが'1 pixel Erosion'の場合は'1 pixel Erosion'が選択されていること", () => {
		// Arrange: erosionMitigation を '1 pixel Erosion' に設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			erosionMitigation: "1 pixel Erosion",
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<ErosionMitigationSelect />);

		// Assert: '1 pixel Erosion'が選択されていることを検証
		expect(screen.getByDisplayValue("1 pixel Erosion")).not.toBeNull();
	});

	test("erosionMitigationが'2 pixel Erosion'の場合は'2 pixel Erosion'が選択されていること", () => {
		// Arrange: erosionMitigation を '2 pixel Erosion' に設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			erosionMitigation: "2 pixel Erosion",
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<ErosionMitigationSelect />);

		// Assert: '2 pixel Erosion'が選択されていることを検証
		expect(screen.getByDisplayValue("2 pixel Erosion")).not.toBeNull();
	});

	test("erosionMitigationが'3 pixel Erosion'の場合は'3 pixel Erosion'が選択されていること", () => {
		// Arrange: erosionMitigation を '3 pixel Erosion' に設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			erosionMitigation: "3 pixel Erosion",
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<ErosionMitigationSelect />);

		// Assert: '3 pixel Erosion'が選択されていることを検証
		expect(screen.getByDisplayValue("3 pixel Erosion")).not.toBeNull();
	});

	test("erosionMitigationが'1 pixel Dilation'の場合は'1 pixel Dilation'が選択されていること", () => {
		// Arrange: erosionMitigation を '1 pixel Dilation' に設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			erosionMitigation: "1 pixel Dilation",
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<ErosionMitigationSelect />);

		// Assert: '1 pixel Dilation'が選択されていることを検証
		expect(screen.getByDisplayValue("1 pixel Dilation")).not.toBeNull();
	});

	test("erosionMitigationが'2 pixel Dilation'の場合は'2 pixel Dilation'が選択されていること", () => {
		// Arrange: erosionMitigation を '2 pixel Dilation' に設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			erosionMitigation: "2 pixel Dilation",
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<ErosionMitigationSelect />);

		// Assert: '2 pixel Dilation'が選択されていることを検証
		expect(screen.getByDisplayValue("2 pixel Dilation")).not.toBeNull();
	});

	test("erosionMitigationが'3 pixel Dilation'の場合は'3 pixel Dilation'が選択されていること", () => {
		// Arrange: erosionMitigation を '3 pixel Dilation' に設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			erosionMitigation: "3 pixel Dilation",
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<ErosionMitigationSelect />);

		// Assert: '3 pixel Dilation'が選択されていることを検証
		expect(screen.getByDisplayValue("3 pixel Dilation")).not.toBeNull();
	});

	test("erosionMitigationがundefinedの場合は空文字が表示されること", () => {
		// Arrange: erosionMitigation を undefined に設定
		useMatchingParamSpy.mockReturnValue({
			...defaultMatchingParam,
			erosionMitigation: undefined,
		});
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<ErosionMitigationSelect />);

		// Assert: 空文字が表示されることを検証
		expect(screen.getByDisplayValue("")).not.toBeNull();
	});

	test("セレクトボックスを開くと全ての選択肢が表示されること", async () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);
		const user = userEvent.setup();
		render(<ErosionMitigationSelect />);

		// Act: セレクトボックスを開く
		const select = screen.getByRole("button", { name: "Off" });
		await user.click(select);

		// Assert: 全ての選択肢が表示されることを検証
		expect(screen.getByRole("option", { name: "Off" })).toBeDefined();
		expect(
			screen.getByRole("option", { name: "1 pixel Erosion" }),
		).toBeDefined();
		expect(
			screen.getByRole("option", { name: "2 pixel Erosion" }),
		).toBeDefined();
		expect(
			screen.getByRole("option", { name: "3 pixel Erosion" }),
		).toBeDefined();
		expect(
			screen.getByRole("option", { name: "1 pixel Dilation" }),
		).toBeDefined();
		expect(
			screen.getByRole("option", { name: "2 pixel Dilation" }),
		).toBeDefined();
		expect(
			screen.getByRole("option", { name: "3 pixel Dilation" }),
		).toBeDefined();
	});

	test("選択肢を変更するとsetErosionMitigationが正しい値で呼ばれること", async () => {
		// Arrange: モック設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		const user = userEvent.setup();
		const setErosionMitigation = vi.fn();
		useSetMatchingParamSpy.mockReturnValue({
			...defaultSetMatchingParam,
			setErosionMitigation,
		});
		render(<ErosionMitigationSelect />);

		// Act: セレクトボックスを操作して'1 pixel Erosion'を選択
		const select = screen.getByRole("button", { name: "Off" });
		await user.click(select);
		await user.click(screen.getByRole("option", { name: "1 pixel Erosion" }));

		// Assert: setErosionMitigationが'1 pixel Erosion'で呼ばれることを検証
		expect(setErosionMitigation).toHaveBeenCalledTimes(1);
		expect(setErosionMitigation).toHaveBeenCalledWith("1 pixel Erosion");
	});

	test("disabled=trueの場合はセレクトボックスが無効化されること", () => {
		// Arrange: disabled プロパティを true に設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<ErosionMitigationSelect disabled={true} />);

		// Assert: セレクトボックスが無効化されていることを検証
		const select = screen.getByDisplayValue("Off") as HTMLSelectElement;
		expect(select.disabled).toBe(true);
	});

	test("disabled=falseかつdisabledImitation()=falseの場合はセレクトボックスが有効化されること", () => {
		// Arrange: disabled=false かつ disabledImitation()=false に設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<ErosionMitigationSelect disabled={false} />);

		// Assert: セレクトボックスが有効化されていることを検証
		const select = screen.getByDisplayValue("Off") as HTMLSelectElement;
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
		render(<ErosionMitigationSelect disabled={false} />);

		// Assert: セレクトボックスが無効化されていることを検証
		const select = screen.getByDisplayValue("Off") as HTMLSelectElement;
		expect(select.disabled).toBe(true);
	});

	test("disabled=trueかつdisabledImitation()=falseの場合はセレクトボックスが無効化されること", () => {
		// Arrange: disabled=true かつ disabledImitation()=false に設定
		useMatchingParamSpy.mockReturnValue(defaultMatchingParam);
		useSetMatchingParamSpy.mockReturnValue(defaultSetMatchingParam);

		// Act: コンポーネントを描画
		render(<ErosionMitigationSelect disabled={true} />);

		// Assert: セレクトボックスが無効化されていることを検証
		const select = screen.getByDisplayValue("Off") as HTMLSelectElement;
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
		render(<ErosionMitigationSelect disabled={true} />);

		// Assert: セレクトボックスが無効化されていることを検証
		const select = screen.getByDisplayValue("Off") as HTMLSelectElement;
		expect(select.disabled).toBe(true);
	});
});
