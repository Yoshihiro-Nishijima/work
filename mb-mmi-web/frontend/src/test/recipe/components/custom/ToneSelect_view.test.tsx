import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as Select from "~/components/elements";
import { ToneSelect } from "~/features/recipe/components/custom";
import * as useCustomParam from "~/features/recipe/hooks/useCustomParam";
import { type ToneType, ToneTypeList } from "~/features/recipe/types";

const useCustomParamSpy = vi.spyOn(useCustomParam, "useCustomParam");
const tone: ToneType = "Clear";
const setTone = vi.fn();
const defaultCustomParam = {
	category: undefined,
	tone,
	sizeX: 0,
	sizeY: 0,
	pitchX: 0,
	pitchY: 0,
	shiftX: 0,
	shiftY: 0,
	enableLayoutX: false,
	enableLayoutY: false,
	setCategory: vi.fn(),
	setTone,
	setSizeX: vi.fn(),
	setSizeY: vi.fn(),
	setPitchX: vi.fn(),
	setPitchY: vi.fn(),
	setShiftX: vi.fn(),
	setShiftY: vi.fn(),
	customDesign: expect.anything(),
};

const selectSpy = vi.spyOn(Select, "Select");

describe("ToneSelect確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		useCustomParamSpy.mockReset();
	});

	test("ToneSelect確認 isReadOnly(disabled):false", async () => {
		useCustomParamSpy.mockReturnValue(defaultCustomParam);

		render(<ToneSelect />);
		expect(screen.queryByDisplayValue("Dark")).toBeNull();
		expect(screen.queryByDisplayValue("Clear")).not.toBeNull();
		// プルダウンをクリック
		await userEvent.click(screen.getByLabelText("Tone"));
		// メニューが見つかることを確認
		expect(screen.queryByText("Dark")).not.toBeNull();

		expect(useCustomParamSpy).toBeCalledTimes(1);

		const selectElement = selectSpy.mock.calls[0][0];
		expect(selectElement.item).toEqual("Clear");
		expect(selectElement.label).toEqual("Tone");
		expect(selectElement.selectOptions).toEqual(ToneTypeList);
		expect(selectElement.disabled).toEqual(false);
	});

	test("ToneSelect確認 isReadOnly(disabled):false tone=undefiend", async () => {
		useCustomParamSpy.mockReturnValue({
			...defaultCustomParam,
			tone: undefined,
		});

		render(<ToneSelect />);
		expect(screen.queryByDisplayValue("Dark")).toBeNull();
		expect(screen.queryByDisplayValue("Clear")).toBeNull();
		// プルダウンをクリック
		await userEvent.click(screen.getByLabelText("Tone"));
		// メニューが見つかることを確認
		expect(screen.queryByText("Dark")).not.toBeNull();

		expect(useCustomParamSpy).toBeCalledTimes(1);

		const selectElement = selectSpy.mock.calls[0][0];
		expect(selectElement.item).toEqual("");
		expect(selectElement.label).toEqual("Tone");
		expect(selectElement.selectOptions).toEqual(ToneTypeList);
		expect(selectElement.disabled).toEqual(false);
	});

	test("ToneSelect確認 isReadOnly(disabled):true", async () => {
		useCustomParamSpy.mockReturnValue(defaultCustomParam);

		render(<ToneSelect isReadonly />);
		
		expect(screen.queryByDisplayValue("Clear")?.getAttribute("disabled")).toBe(
			"",
		);

		expect(useCustomParamSpy).toBeCalledTimes(1);

		const selectElement = selectSpy.mock.calls[0][0];
		expect(selectElement.item).toEqual("Clear");
		expect(selectElement.label).toEqual("Tone");
		expect(selectElement.selectOptions).toEqual(ToneTypeList);
		expect(selectElement.disabled).toEqual(true);
	});

	test("ToneSelect確認 setTone確認", async () => {
		useCustomParamSpy.mockReturnValue(defaultCustomParam);

		render(<ToneSelect />);

		selectSpy.mock.calls[0][0].setItem("Dark");
		expect(setTone).toBeCalledWith("Dark");
	});
});
