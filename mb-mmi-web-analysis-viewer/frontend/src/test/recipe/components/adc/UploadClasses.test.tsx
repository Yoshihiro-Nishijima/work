import { cleanup, render } from "@testing-library/react";
import { Provider } from "jotai";
import { afterEach, expect, test } from "vitest";

import { UploadClasses } from "~/features/recipe/components/adc";

afterEach(cleanup);

function checkboxValues(container: HTMLElement) {
	const nodes = container.querySelectorAll("input");
	const all = nodes[0];

	return {
		all: {
			checked: all.checked,
			indeterminate: all.dataset.indeterminate,
		},
		cat1: nodes[1].checked,
		cat2: nodes[2].checked,
		cat3: nodes[3].checked,
		cat4: nodes[4].checked,
		cat5: nodes[5].checked,
		cat6: nodes[6].checked,
		cat7: nodes[7].checked,
		cat8: nodes[8].checked,
		cat9: nodes[9].checked,
		cat10: nodes[10].checked,
	};
}

test("initial state", () => {
	const { container } = render(<UploadClasses />, { wrapper: Provider });

	expect(checkboxValues(container)).toEqual({
		all: {
			checked: true,
			indeterminate: "false",
		},
		cat1: true,
		cat2: true,
		cat3: true,
		cat4: true,
		cat5: true,
		cat6: true,
		cat7: true,
		cat8: true,
		cat9: true,
		cat10: true,
	});
});

test("deselect all", () => {
	const { container, getByLabelText } = render(<UploadClasses />, {
		wrapper: Provider,
	});

	getByLabelText("All").click();

	expect(checkboxValues(container)).toEqual({
		all: {
			checked: false,
			indeterminate: "false",
		},
		cat1: false,
		cat2: false,
		cat3: false,
		cat4: false,
		cat5: false,
		cat6: false,
		cat7: false,
		cat8: false,
		cat9: false,
		cat10: false,
	});
});

test("select all", () => {
	const { container, getByLabelText } = render(<UploadClasses />, {
		wrapper: Provider,
	});

	getByLabelText("All").click();
	getByLabelText("All").click();

	expect(checkboxValues(container)).toEqual({
		all: {
			checked: true,
			indeterminate: "false",
		},
		cat1: true,
		cat2: true,
		cat3: true,
		cat4: true,
		cat5: true,
		cat6: true,
		cat7: true,
		cat8: true,
		cat9: true,
		cat10: true,
	});
});

test("deselect/select CAT1", () => {
	const { container, getByLabelText } = render(<UploadClasses />, {
		wrapper: Provider,
	});

	getByLabelText("CAT1").click();

	expect(checkboxValues(container)).toEqual({
		all: {
			checked: false,
			indeterminate: "true",
		},
		cat1: false,
		cat2: true,
		cat3: true,
		cat4: true,
		cat5: true,
		cat6: true,
		cat7: true,
		cat8: true,
		cat9: true,
		cat10: true,
	});

	getByLabelText("CAT1").click();

	expect(checkboxValues(container)).toEqual({
		all: {
			checked: true,
			indeterminate: "false",
		},
		cat1: true,
		cat2: true,
		cat3: true,
		cat4: true,
		cat5: true,
		cat6: true,
		cat7: true,
		cat8: true,
		cat9: true,
		cat10: true,
	});
});

test("select/deselect CAT2", () => {
	const { container, getByLabelText } = render(<UploadClasses />, {
		wrapper: Provider,
	});

	getByLabelText("All").click();
	getByLabelText("CAT2").click();

	expect(checkboxValues(container)).toEqual({
		all: {
			checked: false,
			indeterminate: "true",
		},
		cat1: false,
		cat2: true,
		cat3: false,
		cat4: false,
		cat5: false,
		cat6: false,
		cat7: false,
		cat8: false,
		cat9: false,
		cat10: false,
	});

	getByLabelText("CAT2").click();

	expect(checkboxValues(container)).toEqual({
		all: {
			checked: false,
			indeterminate: "false",
		},
		cat1: false,
		cat2: false,
		cat3: false,
		cat4: false,
		cat5: false,
		cat6: false,
		cat7: false,
		cat8: false,
		cat9: false,
		cat10: false,
	});
});
