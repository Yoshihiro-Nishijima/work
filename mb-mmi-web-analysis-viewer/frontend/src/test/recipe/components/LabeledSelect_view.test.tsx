import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as LabeledFormGrid from "~/components/elements/LabeledFormGrid";
import * as Select from "~/components/elements/Select";
import { LabeledSelect } from "~/features/recipe/components";

const labeledFormGridSpy = vi.spyOn(LabeledFormGrid, "LabeledFormGrid");
const selectSpy = vi.spyOn(Select, "Select");
describe("LabeledSelect Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("必須パラメータのみ設定描画確認", () => {
		const setItem = vi.fn();
		render(
			<LabeledSelect
				label="LabeledSelect test"
				item="AAA"
				setItem={setItem}
				selectOptions={["AAA", "BBB", "CCC"]}
			/>,
		);

		const labeledFormGrid = labeledFormGridSpy.mock.calls[0][0];
		const selectElement = selectSpy.mock.calls[0][0];

		expect(labeledFormGrid.label).toEqual("LabeledSelect test");
		expect(labeledFormGrid.labelXs).toEqual(5);
		expect(labeledFormGrid.disabled).toEqual(false);
		expect(selectElement.item).toEqual("AAA");
		expect(selectElement.selectOptions).toEqual(["AAA", "BBB", "CCC"]);
		expect(selectElement.selectOptionsText).toEqual([]);
		expect(selectElement.disabled).toEqual(false);
		expect(selectElement.menuItemSx).toBeUndefined();
		expect(selectElement.fullWidth).toBe(false);
	});
	test("初期値を変更して全パラメータ設定描画確認", () => {
		const setItem = vi.fn();
		render(
			<LabeledSelect
				label="LabeledSelect test"
				item="AAA"
				setItem={setItem}
				selectOptions={["AAA", "BBB", "CCC"]}
				selectOptionsText={["111", "222", "333"]}
				disabled
				labelXs={6}
				menuItemSx={{ justifyContent: "flex-end" }}
				fullWidth
			/>,
		);

		const labeledFormGrid = labeledFormGridSpy.mock.calls[0][0];
		const selectElement = selectSpy.mock.calls[0][0];

		expect(labeledFormGrid.label).toEqual("LabeledSelect test");
		expect(labeledFormGrid.labelXs).toEqual(6);
		expect(labeledFormGrid.disabled).toEqual(true);
		expect(selectElement.item).toEqual("AAA");
		expect(selectElement.selectOptions).toEqual(["AAA", "BBB", "CCC"]);
		expect(selectElement.selectOptionsText).toEqual(["111", "222", "333"]);
		expect(selectElement.disabled).toEqual(true);
		expect(selectElement.menuItemSx).toEqual({ justifyContent: "flex-end" });
		expect(selectElement.fullWidth).toBe(true);
	});
	test("空文字描画確認", () => {
		const setItem = vi.fn();
		const { container } = render(
			<LabeledSelect
				label="LabeledSelect test"
				item=""
				setItem={setItem}
				selectOptions={["AAA", "BBB", "CCC"]}
			/>,
		);
		const nativeInput = container.querySelector(
			'input[aria-hidden="true"]',
		) as HTMLInputElement;
		expect(nativeInput).not.toBeNull();
		expect(nativeInput.value).toBe("");
	});
});
