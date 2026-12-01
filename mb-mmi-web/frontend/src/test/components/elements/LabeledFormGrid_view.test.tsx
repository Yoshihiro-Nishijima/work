import { TextField } from "@mui/material";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";

import { LabeledFormGrid } from "~/components/elements";

describe("LabeledFormGrid Render確認", () => {
	afterEach(() => {
		cleanup();
	});
	test("LabeledFormGrid 必須パラメータのみ設定した場合", () => {
		const { container } = render(
			<LabeledFormGrid label="LabeledFormGrid test">
				<TextField value="AAA" />
			</LabeledFormGrid>,
		);

		const labelNode = screen.getByText("LabeledFormGrid test") as HTMLElement;
		const labelGrid = labelNode.closest('[class*="MuiGrid-root"]');
		const childGrid = labelGrid?.parentElement?.children[1] as Element | null;
		const labelTypography = container.querySelector(".MuiTypography-root");

		expect(labelGrid).not.toBeNull();
		expect(childGrid).not.toBeNull();
		if (labelGrid) expect(labelGrid.className).toContain("MuiGrid-grid-xs-4");
		if (childGrid) expect(childGrid.className).toContain("MuiGrid-grid-xs-8");
		expect(labelTypography).not.toBeNull();
		if (labelTypography) {
			expect(getComputedStyle(labelTypography).textAlign).toBe("right");
		}
		expect(screen.queryByText("LabeledFormGrid test")).not.toBeNull();
		const input = screen.getByDisplayValue("AAA") as HTMLInputElement;
		expect(input.disabled).toBeFalsy();
		expect(input).not.toBeNull();
	});

	test("LabeledFormGrid labelAlign=center、labelXs+childXs=12、disabled=falseに設定した場合", () => {
		const { container } = render(
			<LabeledFormGrid
				label="LabeledFormGrid test"
				labelAlign="center"
				labelXs={5}
				childXs={7}
				disabled={false}
			>
				<TextField value="AAA" />
			</LabeledFormGrid>,
		);

		const labelNode = screen.getByText("LabeledFormGrid test") as HTMLElement;
		const labelGrid = labelNode.closest('[class*="MuiGrid-root"]');
		const childGrid = labelGrid?.parentElement?.children[1] as Element | null;
		const labelTypography = container.querySelector(".MuiTypography-root");

		expect(labelGrid).not.toBeNull();
		expect(childGrid).not.toBeNull();
		if (labelGrid) expect(labelGrid.className).toContain("MuiGrid-grid-xs-5");
		if (childGrid) expect(childGrid.className).toContain("MuiGrid-grid-xs-7");
		if (labelTypography) {
			expect(getComputedStyle(labelTypography).textAlign).toBe("center");
		}
		expect(screen.queryByText("LabeledFormGrid test")).not.toBeNull();
		expect(screen.queryByDisplayValue("AAA")).not.toBeNull();
		// LabeledFormGridのdisabledはtext色を切り替える仕様。色定義はmuiのclass定義のため検証外とする。
	});

	test("LabeledFormGrid labelAlign=leftに設定した場合", () => {
		render(
			<LabeledFormGrid label="LabeledFormGrid test" labelAlign="left">
				<TextField value="AAA" />
			</LabeledFormGrid>,
		);

		const labelTypography = document.querySelector(
			".MuiTypography-root",
		) as HTMLElement | null;

		if (labelTypography) {
			expect(getComputedStyle(labelTypography).textAlign).toBe("left");
		}
	});

	test("LabeledFormGrid labelXsに小数を指定した場合の挙動", () => {
		render(
			<LabeledFormGrid label="LabeledFormGrid test" labelXs={3.5} childXs={8.5}>
				<TextField value="CCC" />
			</LabeledFormGrid>,
		);

		const labelNode = screen.getByText("LabeledFormGrid test") as HTMLElement;
		const labelGrid = labelNode.closest(
			'[class*="MuiGrid-root"]',
		) as HTMLElement | null;
		const childGrid =
			(labelGrid?.parentElement?.children[1] as HTMLElement | null) ?? null;

		expect(labelGrid).not.toBeNull();
		expect(childGrid).not.toBeNull();
		if (labelGrid) expect(labelGrid.className).toContain("MuiGrid-grid-xs-3.5");
		if (childGrid) expect(childGrid.className).toContain("MuiGrid-grid-xs-8.5");
		expect(screen.queryByText("LabeledFormGrid test")).not.toBeNull();
		expect(screen.queryByDisplayValue("CCC")).not.toBeNull();
	});

	test("LabeledFormGrid labelXsとchildXsの合計が12を上回る場合、childXsが 12-labelXs に調整されることを確認", () => {
		render(
			<LabeledFormGrid label="LabeledFormGrid test" labelXs={3} childXs={10}>
				<TextField value="BBB" />
			</LabeledFormGrid>,
		);

		// labelXs=3, childXs=10で合計13になるが、childXsは12-3=9に調整される
		const labelNode = screen.getByText("LabeledFormGrid test") as HTMLElement;
		const labelGrid = labelNode.closest(
			'[class*="MuiGrid-root"]',
		) as HTMLElement | null;
		const childGrid =
			(labelGrid?.parentElement?.children[1] as HTMLElement | null) ?? null;

		expect(labelGrid).not.toBeNull();
		expect(childGrid).not.toBeNull();
		if (labelGrid) expect(labelGrid.className).toContain("MuiGrid-grid-xs-3");
		if (childGrid) expect(childGrid.className).toContain("MuiGrid-grid-xs-9");
		expect(screen.queryByText("LabeledFormGrid test")).not.toBeNull();
		expect(screen.queryByDisplayValue("BBB")).not.toBeNull();
	});

	test("LabeledFormGrid labelXsとchildXsの合計が12を下回る場合、childXsが 12-labelXs に調整されることを確認", () => {
		render(
			<LabeledFormGrid label="LabeledFormGrid test" labelXs={3} childXs={6}>
				<TextField value="BBB" />
			</LabeledFormGrid>,
		);

		// labelXs=3, childXs=6で合計9になるが、childXsは12-3=9に調整される
		const labelNode = screen.getByText("LabeledFormGrid test") as HTMLElement;
		const labelGrid = labelNode.closest(
			'[class*="MuiGrid-root"]',
		) as HTMLElement | null;
		const childGrid =
			(labelGrid?.parentElement?.children[1] as HTMLElement | null) ?? null;

		expect(labelGrid).not.toBeNull();
		expect(childGrid).not.toBeNull();
		if (labelGrid) expect(labelGrid.className).toContain("MuiGrid-grid-xs-3");
		if (childGrid) expect(childGrid.className).toContain("MuiGrid-grid-xs-9");
		expect(screen.queryByText("LabeledFormGrid test")).not.toBeNull();
		expect(screen.queryByDisplayValue("BBB")).not.toBeNull();
	});

	test("LabeledFormGrid labelXsに11を上回る数を指定した場合、11に調整されることを確認", () => {
		render(
			<LabeledFormGrid label="LabeledFormGrid test" labelXs={15} childXs={14}>
				<TextField value="DDD" />
			</LabeledFormGrid>,
		);

		const labelNode = screen.getByText("LabeledFormGrid test") as HTMLElement;
		const labelGrid = labelNode.closest(
			'[class*="MuiGrid-root"]',
		) as HTMLElement | null;
		const childGrid =
			(labelGrid?.parentElement?.children[1] as HTMLElement | null) ?? null;

		expect(labelGrid).not.toBeNull();
		expect(childGrid).not.toBeNull();
		if (labelGrid) expect(labelGrid.className).toContain("MuiGrid-grid-xs-11");
		if (childGrid) expect(childGrid.className).toContain("MuiGrid-grid-xs-1");
		expect(screen.queryByText("LabeledFormGrid test")).not.toBeNull();
		expect(screen.queryByDisplayValue("DDD")).not.toBeNull();
	});

	test("LabeledFormGrid labelXsに1を下回る数を指定した場合、1に調整されることを確認", () => {
		render(
			<LabeledFormGrid label="LabeledFormGrid test" labelXs={-2} childXs={15}>
				<TextField value="DDD" />
			</LabeledFormGrid>,
		);

		const labelNode = screen.getByText("LabeledFormGrid test") as HTMLElement;
		const labelGrid = labelNode.closest(
			'[class*="MuiGrid-root"]',
		) as HTMLElement | null;
		const childGrid =
			(labelGrid?.parentElement?.children[1] as HTMLElement | null) ?? null;

		expect(labelGrid).not.toBeNull();
		expect(childGrid).not.toBeNull();
		if (labelGrid) expect(labelGrid.className).toContain("MuiGrid-grid-xs-1");
		if (childGrid) expect(childGrid.className).toContain("MuiGrid-grid-xs-11");
		expect(screen.queryByText("LabeledFormGrid test")).not.toBeNull();
		expect(screen.queryByDisplayValue("DDD")).not.toBeNull();
	});
});
