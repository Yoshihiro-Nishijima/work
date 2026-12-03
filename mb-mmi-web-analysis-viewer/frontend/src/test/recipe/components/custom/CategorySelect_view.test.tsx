import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as Select from "~/components/elements";
import { CategorySelect } from "~/features/recipe/components/custom";
import * as useCustomParam from "~/features/recipe/hooks/useCustomParam";
import type { CategoryType } from "~/features/recipe/types";

const useCustomParamSpy = vi.spyOn(useCustomParam, "useCustomParam");
const category: CategoryType = "H-Line";
const setCategory = vi.fn();
const defaultCustomParam = {
	category,
	tone: undefined,
	sizeX: 0,
	sizeY: 0,
	pitchX: 0,
	pitchY: 0,
	shiftX: 0,
	shiftY: 0,
	enableLayoutX: false,
	enableLayoutY: false,
	setCategory,
	setTone: vi.fn(),
	setSizeX: vi.fn(),
	setSizeY: vi.fn(),
	setPitchX: vi.fn(),
	setPitchY: vi.fn(),
	setShiftX: vi.fn(),
	setShiftY: vi.fn(),
	customDesign: expect.anything(),
};

const selectSpy = vi.spyOn(Select, "Select");

describe("CategorySelect確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		useCustomParamSpy.mockReset();
	});

	test("CategorySelect確認 isReadOnly:false category!=undefiened", async () => {
		useCustomParamSpy.mockReturnValue(defaultCustomParam);

		render(<CategorySelect />);
		expect(screen.queryByDisplayValue("V-Line")).toBeNull();
		expect(screen.queryByDisplayValue("H-Line")).not.toBeNull();
		// プルダウンをクリック
		await userEvent.click(screen.getByLabelText("Category"));
		// メニューが見つかることを確認
		expect(screen.queryByText("V-Line")).not.toBeNull();

		expect(useCustomParamSpy).toBeCalledTimes(1);

		const selectElement = selectSpy.mock.calls[0][0];
		expect(selectElement.item).toEqual("H-Line");
		expect(selectElement.label).toEqual("Category");
		expect(selectElement.selectOptions).toEqual(["V-Line", "H-Line", "Hole"]);
		expect(selectElement.disabled).toEqual(false);
	});

	test("CategorySelect確認 isReadOnly:false category=undefiened", async () => {
		useCustomParamSpy.mockReturnValue({
			...defaultCustomParam,
			category: undefined,
		});

		render(<CategorySelect />);
		expect(screen.queryByDisplayValue("V-Line")).toBeNull();
		expect(screen.queryByDisplayValue("H-Line")).toBeNull();
		// プルダウンをクリック
		await userEvent.click(screen.getByLabelText("Category"));
		// メニューが見つかることを確認
		expect(screen.queryByText("V-Line")).not.toBeNull();

		expect(useCustomParamSpy).toBeCalledTimes(1);

		const selectElement = selectSpy.mock.calls[0][0];
		expect(selectElement.item).toEqual("");
		expect(selectElement.label).toEqual("Category");
		expect(selectElement.selectOptions).toEqual(["V-Line", "H-Line", "Hole"]);
		expect(selectElement.disabled).toEqual(false);
	});

	test("CategorySelect確認 isReadOnly:true", async () => {
		useCustomParamSpy.mockReturnValue(defaultCustomParam);

		render(<CategorySelect isReadonly />);
		expect(screen.queryByDisplayValue("H-Line")?.getAttribute("disabled")).toBe(
			"",
		);
		expect(useCustomParamSpy).toBeCalledTimes(1);

		const selectElement = selectSpy.mock.calls[0][0];
		expect(selectElement.item).toEqual("H-Line");
		expect(selectElement.label).toEqual("Category");
		expect(selectElement.selectOptions).toEqual(["V-Line", "H-Line", "Hole"]);
		expect(selectElement.disabled).toEqual(true);
	});

	test("CategorySelect確認 setCatregory確認", async () => {
		useCustomParamSpy.mockReturnValue(defaultCustomParam);

		render(<CategorySelect />);

		selectSpy.mock.calls[0][0].setItem("V-Line");
		expect(setCategory).toBeCalledWith("V-Line");
	});
});
