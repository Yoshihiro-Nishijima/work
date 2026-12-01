import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

const namespace = "CheckboxFieldSet_view.test";
vi.mock("@mui/material", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@mui/material")>();
	const boxHandle = defineComponentCapture("Box", {
		testId: "box-mock",
		renderLabel: (props) => {
			// children を持つ場合はそれをレンダリング
			const p = props as { children?: React.ReactNode };
			return p.children ?? "BOX";
		},
		// このテストファイル専用の名前空間を直接指定する
		namespace: "CheckboxFieldSet_view.test",
	});
	registerToGlobalRegistry(boxHandle);
	return {
		...actual,
		Box: boxHandle.comp,
	};
});

import { CheckboxFieldSet } from "~/features/training-param-setting/components/CheckboxFieldSet";

const setHandleChangeCheckbox = vi.fn();

describe("CheckboxFieldSet", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		resetGlobalCaptureRegistry(namespace);
	});
	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	test("checked=false の場合", () => {
		// Arrange
		// Act
		render(
			<CheckboxFieldSet
				label="test"
				checked={false}
				setChecked={setHandleChangeCheckbox}
			>
				<div>testChild</div>
			</CheckboxFieldSet>,
		);

		// Assert
		const boxHandle = getFromGlobalRegistry("Box", namespace);
		const boxCaptured = boxHandle?.getCaptured() ?? [];
		expect(boxCaptured).toHaveLength(1);
		expect(boxCaptured[0]).toMatchObject({
			component: "fieldset",
			sx: { borderWidth: "thin", width: "100%" },
		});

		const checkboxFieldSet = screen.queryByRole("checkbox", { name: "test" });
		expect(checkboxFieldSet).not.toBeNull();
		expect(checkboxFieldSet).toHaveProperty("checked", false);
		expect(screen.queryByText("testChild")).not.toBeNull();
	});

	test("checked=true の場合", () => {
		// Arrange
		// Act
		render(
			<CheckboxFieldSet
				label="test"
				checked={true}
				setChecked={setHandleChangeCheckbox}
			>
				<div>testChild</div>
			</CheckboxFieldSet>,
		);

		// Assert
		const boxHandle = getFromGlobalRegistry("Box", namespace);
		const boxCaptured = boxHandle?.getCaptured() ?? [];
		expect(boxCaptured).toHaveLength(1);
		expect(boxCaptured[0]).toMatchObject({
			component: "fieldset",
			sx: { borderWidth: "thin", width: "100%" },
		});

		const checkboxFieldSet = screen.queryByRole("checkbox", { name: "test" });
		expect(checkboxFieldSet).not.toBeNull();
		expect(checkboxFieldSet).toHaveProperty("checked", true);
		expect(screen.queryByText("testChild")).not.toBeNull();
	});

	test("Checkbox クリック(off→on) handleChangeCheckbox が true で呼ばれる", async () => {
		// Arrange
		render(
			<CheckboxFieldSet
				label="test"
				checked={false}
				setChecked={setHandleChangeCheckbox}
			>
				<div>testChild</div>
			</CheckboxFieldSet>,
		);
		const user = userEvent.setup();
		const checkbox = screen.getByRole("checkbox", { name: "test" });

		// Act
		await user.click(checkbox);

		// Assert
		expect(setHandleChangeCheckbox).toBeCalledWith(true);
	});

	test("Checkbox クリック(on→off) handleChangeCheckbox が false で呼ばれる", async () => {
		// Arrange
		render(
			<CheckboxFieldSet
				label="test"
				checked={true}
				setChecked={setHandleChangeCheckbox}
			>
				<div>testChild</div>
			</CheckboxFieldSet>,
		);
		const user = userEvent.setup();
		const checkbox = screen.getByRole("checkbox", { name: "test" });

		// Act
		await user.click(checkbox);

		// Assert
		expect(setHandleChangeCheckbox).toBeCalledWith(false);
	});
});
