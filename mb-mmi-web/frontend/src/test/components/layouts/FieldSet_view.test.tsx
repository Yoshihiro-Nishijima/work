import { Stack } from "@mui/material";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";

import { Fieldset } from "~/components/layouts";

describe("FieldSet Render確認", () => {
	afterEach(() => {
		cleanup();
	});
	test("FieldSet 任意パラメータ省略時にデフォルト値で表示されること", () => {
		const { container } = render(
			<Fieldset legend="FieldSet test">
				<Stack direction="row" spacing={1} />
			</Fieldset>,
		);

		expect(screen.queryByText("FieldSet test")).not.toBeNull();
		const legendEl = container.querySelector("legend");
		if (legendEl) {
			expect(getComputedStyle(legendEl).color).toBe("rgba(0, 0, 0, 0.6)");
		}
		const fieldset = container.querySelector("fieldset");
		if (fieldset) {
			expect(getComputedStyle(fieldset).backgroundColor).toBe(
				"rgba(0, 0, 0, 0)",
			);
		}
	});

	test("FieldSet 任意パラメータをすべて設定して表示されること", () => {
		const { container } = render(
			<Fieldset legend="FieldSet test" sx={{ backgroundColor: "#eee" }}>
				<Stack direction="row" spacing={1} />
			</Fieldset>,
		);

		expect(screen.queryByText("FieldSet test")).not.toBeNull();
		const legendEl = container.querySelector("legend");
		if (legendEl) {
			expect(getComputedStyle(legendEl).color).toBe("rgba(0, 0, 0, 0.6)");
		}
		const fieldset = container.querySelector("fieldset");
		if (fieldset) {
			expect(getComputedStyle(fieldset).backgroundColor).toBe(
				"rgb(238, 238, 238)",
			);
		}
	});
});
