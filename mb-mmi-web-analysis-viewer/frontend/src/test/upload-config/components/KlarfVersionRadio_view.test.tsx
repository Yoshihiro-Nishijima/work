import { cleanup, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

interface RadioGroupProps extends Record<string, unknown> {}
interface FormControlLabelProps extends Record<string, unknown> {}

const namespace = "KlarfVersionRadio_view.test";

vi.mock("@mui/material", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@mui/material")>();

	const radioGroupHandle = defineComponentCapture<RadioGroupProps>(
		"RadioGroup",
		{
			testId: "radiogroup-mock",
			renderLabel: (props) => {
				const p = props as {
					children?: React.ReactNode;
					onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
					value?: string;
				};
				// onChangeをchildrenに伝播
				const children = React.Children.map(p.children, (child) => {
					if (React.isValidElement(child)) {
						return React.cloneElement(child, {
							...child.props,
							onChange: p.onChange,
						} as React.Attributes);
					}
					return child;
				});
				return children ?? "RADIOGROUP";
			},
			namespace: "KlarfVersionRadio_view.test",
		},
	);
	const FormControlLabelHandle = defineComponentCapture<FormControlLabelProps>(
		"FormControlLabel",
		{
			testId: "formcontrollabel-mock",
			renderLabel: (props) => {
				const p = props as {
					label?: string;
					value?: string;
					onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
				};
				return React.createElement(
					"div",
					{},
					React.createElement("input", {
						type: "radio",
						value: p.value,
						"aria-label": p.label ?? p.value,
						onChange: p.onChange,
					}),
					p.label ?? p.value,
				);
			},
			namespace: "KlarfVersionRadio_view.test",
		},
	);
	registerToGlobalRegistry(radioGroupHandle);
	registerToGlobalRegistry(FormControlLabelHandle);
	return {
		...actual,
		RadioGroup: radioGroupHandle.comp,
		FormControlLabel: FormControlLabelHandle.comp,
	};
});

vi.mock("~/components/layouts", async (importOriginal) => {
	const actual = await importOriginal<typeof import("~/components/layouts")>();

	interface FieldsetProps extends Record<string, unknown> {}
	const fieldsetHandle = defineComponentCapture<FieldsetProps>("Fieldset", {
		testId: "fieldset-mock",
		renderLabel: (props) => {
			const p = props as { children?: React.ReactNode };
			return p.children ?? "FIELDSET";
		},
		namespace: "KlarfVersionRadio_view.test",
	});
	registerToGlobalRegistry(fieldsetHandle);
	return {
		...actual,
		Fieldset: fieldsetHandle.comp,
	};
});

import { KlarfVersionRadio } from "~/features/upload-config/components/KlarfVersionRadio";

const setKlarfVersion = vi.fn();
const klarfVersion = "1.2";

describe("KlarfVersionRadio", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		resetGlobalCaptureRegistry(namespace);
	});
	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	test("初期表示", () => {
		render(
			<KlarfVersionRadio
				klarfVersion={klarfVersion}
				setKlarfVersion={setKlarfVersion}
			/>,
		);

		const fieldSet = getFromGlobalRegistry("Fieldset", namespace);
		const fieldSetCaptured = fieldSet?.getCaptured() ?? [];
		expect(fieldSetCaptured).toHaveLength(1);
		const fieldSetProps = fieldSetCaptured[0] as Record<string, unknown>;
		expect(fieldSetProps.legend).toBe("Klarf version");

		const radioGroup = getFromGlobalRegistry("RadioGroup", namespace);
		const radioGroupCaptured = radioGroup?.getCaptured() ?? [];
		expect(radioGroupCaptured).toHaveLength(1);
		const radioGroupProps = radioGroupCaptured[0] as Record<string, unknown>;
		expect(radioGroupProps.value).toBe(klarfVersion);

		const formControlLabel = getFromGlobalRegistry(
			"FormControlLabel",
			namespace,
		);
		const formControlLabelCaptured = formControlLabel?.getCaptured() ?? [];
		expect(formControlLabelCaptured).toHaveLength(2);
		const formControlLabelProps1 = formControlLabelCaptured[0] as Record<
			string,
			unknown
		>;
		expect(formControlLabelProps1.value).toBe("1.2");
		expect(formControlLabelProps1.label).toBe("1.2");
		const formControlLabelProps2 = formControlLabelCaptured[1] as Record<
			string,
			unknown
		>;
		expect(formControlLabelProps2.value).toBe("1.8");
		expect(formControlLabelProps2.label).toBe("1.8");
	});

	test("radioボタンをクリックした場合", async () => {
		const user = userEvent.setup();
		const { getByRole } = render(
			<KlarfVersionRadio
				klarfVersion={klarfVersion}
				setKlarfVersion={setKlarfVersion}
			/>,
		);
		const radioBtn18 = getByRole("radio", { name: "1.8" });
		expect(radioBtn18).not.toBeNull();
		const radioBtn12 = getByRole("radio", { name: "1.2" });
		expect(radioBtn12).not.toBeNull();

		await user.click(radioBtn18);
		expect(setKlarfVersion).toHaveBeenCalledWith("1.8");

		setKlarfVersion.mockClear();

		await user.click(radioBtn12);
		expect(setKlarfVersion).toHaveBeenCalledWith("1.2");
	});
});
