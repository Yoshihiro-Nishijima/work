import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { Select } from "~/components/elements";

describe("Select Render確認", () => {
	afterEach(() => {
		cleanup();
	});

	test("Select 必須パラメータのみ設定描画確認", () => {
		const setItem = vi.fn();
		render(
			<Select
				item="AAA"
				setItem={setItem}
				selectOptions={["AAA", "BBB", "CCC"]}
			/>,
		);

		expect(screen.queryByText("Select test")).toBeNull();
		expect(screen.queryByDisplayValue("AAA")).not.toBeNull();
		expect(
			screen.queryByDisplayValue("AAA")?.getAttribute("disabled"),
		).toBeNull();
	});

	test("Select 初期値を変更して全パラメータ設定描画確認", () => {
		const setItem = vi.fn();
		const { container } = render(
			<Select
				item="AAA"
				setItem={setItem}
				selectOptions={["AAA", "BBB", "CCC"]}
				selectOptionsText={["111", "222", "333"]}
				label="Select test"
				sx={{ backgroundColor: "#eee" }}
				disabled
				fullWidth
				renderOption={(_val, index) => <span>Option{index + 1}:</span>}
			/>,
		);

		const selectElement = screen.queryByDisplayValue("AAA");
		expect(container.querySelector("label")).not.toBeNull();
		expect(screen.queryByText("Select test")).not.toBeNull();
		expect(selectElement).not.toBeNull();
		expect(selectElement?.getAttribute("disabled")).toBe("");
		expect(screen.queryByText("Option1:")).not.toBeNull();
	});

	test("Select 空文字描画確認", () => {
		const setItem = vi.fn();
		render(
			<Select
				item=""
				setItem={setItem}
				selectOptions={["AAA", "BBB", "CCC"]}
			/>,
		);

		expect(screen.queryByDisplayValue("")).not.toBeNull();
	});

	test("Select menuItemSxが適用されること", () => {
		// Arrange
		const setItem = vi.fn();
		render(
			<Select
				item="AAA"
				setItem={setItem}
				selectOptions={["AAA", "BBB", "CCC"]}
				menuItemSx={{ justifyContent: "flex-end" }}
			/>,
		);

		// Act
		fireEvent.mouseDown(screen.getByRole("button"));

		// Assert
		const options = screen.getAllByRole("option");
		const firstOptionStyle = getComputedStyle(options[0]);
		expect(firstOptionStyle.justifyContent).toBe("flex-end");
	});
});
