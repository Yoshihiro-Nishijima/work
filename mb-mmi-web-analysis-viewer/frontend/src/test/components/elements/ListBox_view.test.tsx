import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

// ArrowDropDownIcon をモックして data-testid を返す
vi.mock("@mui/icons-material/ArrowDropDown", () => ({
	default: () =>
		require("react").createElement("span", {
			"data-testid": "ArrowDropDownIcon",
		}),
}));

import { ListBox } from "~/components/elements/ListBox";

describe("ListBox Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	test("ListBox 必須パラメータのみ設定した場合", () => {
		const setText = vi.fn();
		render(
			<ListBox text="AAA" setText={setText} selectOptions={["AAA", "BBB"]} />,
		);

		expect(screen.queryByText("ListBox test")).toBeNull();
		expect(screen.getByDisplayValue("AAA")).not.toBeNull();
		const combobox = screen.getByRole("combobox");
		const formControl = combobox.closest(".MuiFormControl-root");
		expect(formControl).not.toBeNull();
		if (formControl) {
			expect(getComputedStyle(formControl).backgroundColor).toBe(
				"rgba(0, 0, 0, 0)",
			);
		}
		expect(combobox.hasAttribute("disabled")).toBe(false);
		expect(screen.getByTestId("ArrowDropDownIcon")).not.toBeNull();
	});

	test("ListBox label、sx、isReadonly=falseを追加で設定した場合", () => {
		const setText = vi.fn();
		render(
			<ListBox
				text="AAA"
				setText={setText}
				label="ListBox test"
				selectOptions={["AAA", "BBB"]}
				sx={{ backgroundColor: "#eee" }}
				isReadonly={false}
			/>,
		);

		expect(screen.getByLabelText("ListBox test")).not.toBeNull();
		expect(screen.getByDisplayValue("AAA")).not.toBeNull();
		const combobox = screen.getByRole("combobox");
		const formControl = combobox.closest(".MuiFormControl-root");
		expect(formControl).not.toBeNull();
		if (formControl) {
			expect(getComputedStyle(formControl).backgroundColor).toBe(
				"rgb(238, 238, 238)",
			);
		}
		expect(combobox.hasAttribute("disabled")).toBe(false);
		expect(screen.getByTestId("ArrowDropDownIcon")).not.toBeNull();
	});

	test("ListBox isReadonly=trueを設定した場合", () => {
		const setText = vi.fn();
		render(
			<ListBox
				text=""
				setText={setText}
				selectOptions={["AAA", "BBB"]}
				isReadonly={true}
			/>,
		);

		const combobox = screen.getByRole("combobox");
		expect(combobox.hasAttribute("disabled")).toBe(true);
	});

	test("ListBox 選択肢をクリックするとsetTextが呼ばれ表示が更新される", async () => {
		const user = userEvent.setup();
		const setText = vi.fn();
		render(
			<ListBox text="" setText={setText} selectOptions={["AAA", "ABC"]} />,
		);

		// テキストフィールドへ入力しても setText が呼ばれない
		const combobox = screen.getByRole("combobox") as HTMLInputElement;
		await user.type(combobox, "A");
		expect(setText).not.toHaveBeenCalled();
		expect(combobox.value).toBe("A");

		await user.click(screen.getByRole("combobox"));
		expect(screen.getByText("AAA")).not.toBeNull();
		expect(screen.getByText("ABC")).not.toBeNull();

		await user.click(screen.getByText("AAA"));

		expect(setText).toHaveBeenCalledWith("AAA");
		expect(screen.getByDisplayValue("AAA")).not.toBeNull();
	});

	test("ListBox テキストフィールドに入力で選択肢がフィルタされる", async () => {
		const user = userEvent.setup();
		const setText = vi.fn();
		render(
			<ListBox
				text=""
				setText={setText}
				selectOptions={["AAA", "BBB", "ABC", "cba"]}
			/>,
		);

		const combobox = screen.getByRole("combobox") as HTMLInputElement;

		await user.click(combobox);
		expect(screen.getByText("AAA")).not.toBeNull();
		expect(screen.getByText("BBB")).not.toBeNull();
		expect(screen.getByText("ABC")).not.toBeNull();
		expect(screen.getByText("cba")).not.toBeNull();

		await user.type(combobox, "B");

		expect(screen.queryByText("AAA")).toBeNull();
		expect(screen.queryByText("BBB")).not.toBeNull();
		expect(screen.queryByText("ABC")).not.toBeNull();
		expect(screen.queryByText("cba")).not.toBeNull();
	});

	test("ListBox フィルタの結果、表示できる選択肢がなくなった場合", async () => {
		const user = userEvent.setup();
		const setText = vi.fn();
		render(
			<ListBox text="" setText={setText} selectOptions={["AAA", "BBB"]} />,
		);

		const combobox = screen.getByRole("combobox") as HTMLInputElement;

		await user.click(combobox);
		expect(screen.getByText("AAA")).not.toBeNull();
		expect(screen.getByText("BBB")).not.toBeNull();
		expect(screen.queryByText("No options")).toBeNull();

		await user.type(combobox, "C");

		expect(screen.queryByText("AAA")).toBeNull();
		expect(screen.queryByText("BBB")).toBeNull();
		expect(screen.queryByText("No options")).not.toBeNull();
	});

	test("ListBox クリアボタン押下時、 setText が空文字で呼ばれる", async () => {
		const user = userEvent.setup();
		const setText = vi.fn();
		render(
			<ListBox text="AAA" setText={setText} selectOptions={["AAA", "BBB"]} />,
		);

		// クリアボタンで、newValueにnullを渡してonChangeを発火する
		await user.click(screen.getByTitle("Clear"));
		expect(setText).toHaveBeenCalledWith("");
	});

	test("ListBox textがselectOptionsに含まれない値の場合、空文字を表示する", () => {
		const setText = vi.fn();
		render(
			<ListBox text="CCC" setText={setText} selectOptions={["AAA", "BBB"]} />,
		);

		const combobox = screen.getByRole("combobox") as HTMLInputElement;
		expect(combobox.value).toBe("");
	});

	test("ListBox selectOptionsが空配列の場合でも正常に表示される", () => {
		const setText = vi.fn();
		render(<ListBox text="" setText={setText} selectOptions={[]} />);

		const combobox = screen.getByRole("combobox");
		expect(combobox).not.toBeNull();
	});
});
