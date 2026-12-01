import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as ModelRunButtonModule from "~/features/adc-annotation/components/ModelRunButton";
import * as RemapCategoriesButtonModule from "~/features/adc-annotation/components/RemapCategoriesButton";
import * as SaveAnnotationButtonModule from "~/features/adc-annotation/components/SaveAnnotationButton";
import { ADCToolBar } from "~/features/adc-annotation/layouts/ADCToolBar";

const modelRunButtonSpy = vi
	.spyOn(ModelRunButtonModule, "ModelRunButton")
	.mockReturnValue(<div data-testid="model-run-button" />);
const remapCategoriesButtonSpy = vi
	.spyOn(RemapCategoriesButtonModule, "RemapCategoriesButton")
	.mockReturnValue(<div data-testid="remap-categories-button" />);
const saveAnnotationButtonSpy = vi
	.spyOn(SaveAnnotationButtonModule, "SaveAnnotationButton")
	.mockReturnValue(<div data-testid="save-annotation-button" />);

describe("ADCToolBar", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("レイアウトに各ボタンが表示される", () => {
		// Arrange

		// Act
		render(<ADCToolBar />);

		// Assert
		expect(screen.queryByTestId("remap-categories-button")).not.toBeNull();
		expect(screen.queryByTestId("save-annotation-button")).not.toBeNull();
		expect(screen.queryByTestId("model-run-button")).not.toBeNull();
		expect(remapCategoriesButtonSpy).toHaveBeenCalledTimes(1);
		expect(saveAnnotationButtonSpy).toHaveBeenCalledTimes(1);
		expect(modelRunButtonSpy).toHaveBeenCalledTimes(1);
	});
});
