import type { GridFilterItem } from "@mui/x-data-grid-pro";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import { dateTimeWithSecondsOperators } from "~/components/elements/DataGrid/DateTimeSecondFilterOperator";

describe("DateTimeSecondFilterOperator ", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	const baseItem: GridFilterItem = {
		id: 1,
		field: "executionDate",
		operator: "is",
		value: undefined,
	};

	// InputComponent を取得するためのヘルパー関数
	const getInputComponent = (allowSeconds?: boolean) => {
		const operator = dateTimeWithSecondsOperators(
			allowSeconds == null ? undefined : { allowSeconds },
		)[0];
		const InputComponent = operator?.InputComponent;
		if (!InputComponent) {
			throw new Error("InputComponent が見つかりません");
		}
		return InputComponent;
	};

	test("秒入力を許可した場合 step が 1 になること", () => {
		// Arrange
		const applyValue = vi.fn();
		const InputComponent = getInputComponent(true);

		// Act
		render(<InputComponent item={baseItem} applyValue={applyValue} />);

		// Assert
		const input = screen.getByLabelText("Value") as HTMLInputElement;
		expect(input.getAttribute("step")).toBe("1");
	});

	test("秒入力を許可しない場合 step が未設定になること", () => {
		// Arrange
		const applyValue = vi.fn();
		const InputComponent = getInputComponent(false);

		// Act
		render(<InputComponent item={baseItem} applyValue={applyValue} />);

		// Assert
		const input = screen.getByLabelText("Value") as HTMLInputElement;
		expect(input.getAttribute("step")).toBeNull();
	});

	test("日時を入力すると秒に変換して applyValue が呼ばれること", async () => {
		// Arrange
		const applyValue = vi.fn();
		const InputComponent = getInputComponent(true);
		const inputValue = "2022-11-16T15:30:01";

		// Act
		render(<InputComponent item={baseItem} applyValue={applyValue} />);
		const input = screen.getByLabelText("Value") as HTMLInputElement;
		await userEvent.type(input, inputValue);

		// Assert
		const expected = Math.floor(new Date(inputValue).getTime() / 1000);
		expect(applyValue).toHaveBeenCalledWith({
			...baseItem,
			value: expected,
		});
	});

	test("空文字の場合は value が null で applyValue が呼ばれること", async () => {
		// Arrange
		const applyValue = vi.fn();
		const InputComponent = getInputComponent(true);

		render(<InputComponent item={baseItem} applyValue={applyValue} />);
		const input = screen.getByLabelText("Value") as HTMLInputElement;
		// 一旦別の値を入力しておく
		await userEvent.type(input, "2022-11-16T15:30:01");
		expect(applyValue).toHaveBeenCalled();
		applyValue.mockClear();

		// Act
		// 空にする
		await userEvent.clear(input);
		expect(applyValue).toHaveBeenCalledWith({
			...baseItem,
			value: null,
		});
	});
});
