import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { Preprocessing } from "~/features/recipe/components/inspection/Preprocessing";
import * as useJobType from "~/features/recipe/hooks/useRecipeCommonParam";

const useJobTypeSpy = vi.spyOn(useJobType, "useJobType");

describe("Preprocessing", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("jobTypeがTrainable D2DBの場合はnullを返すこと", () => {
		// Arrange
		useJobTypeSpy.mockReturnValue("Trainable D2DB");

		// Act
		const container = Preprocessing();

		// Assert
		expect(container).toBeNull();
	});

	test("jobTypeがTrainable D2Dの場合はnullを返すこと", () => {
		// Arrange
		useJobTypeSpy.mockReturnValue("Trainable D2D");

		// Act
		const container = Preprocessing();

		// Assert
		expect(container).toBeNull();
	});

	test("jobTypeがMatchingの場合はnullを返すこと", () => {
		// Arrange
		useJobTypeSpy.mockReturnValue("Matching");

		// Act
		const container = Preprocessing();

		// Assert
		expect(container).toBeNull();
	});

	test("jobTypeがCameraの場合はnullを返すこと", () => {
		// Arrange
		useJobTypeSpy.mockReturnValue("Camera");

		// Act
		const container = Preprocessing();

		// Assert
		expect(container).toBeNull();
	});

	test("C2Cの場合に全ての子セクションが表示されること", () => {
		// Arrange
		useJobTypeSpy.mockReturnValue("C2C");

		// Act
		render(<Preprocessing />);

		// Assert
		expect(screen.getByText("Preprocessing")).toBeDefined();
		expect(screen.queryByText("Brightness Contrast Correction")).not.toBeNull();
		expect(screen.queryByText("Blur")).not.toBeNull();
		expect(screen.queryByText("Zoom")).not.toBeNull();
	});

	test("D2Dの場合に全ての子セクションが表示されること", () => {
		// Arrange
		useJobTypeSpy.mockReturnValue("D2D");

		// Act
		render(<Preprocessing />);

		// Assert
		expect(screen.getByText("Preprocessing")).toBeDefined();
		expect(screen.queryByText("Brightness Contrast Correction")).not.toBeNull();
		expect(screen.queryByText("Blur")).not.toBeNull();
		expect(screen.queryByText("Zoom")).not.toBeNull();
	});
});
