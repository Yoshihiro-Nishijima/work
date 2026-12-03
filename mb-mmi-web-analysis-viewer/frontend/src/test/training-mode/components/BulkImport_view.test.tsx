import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { BulkImport } from "~/features/training-mode/components/BulkImport";
import * as ImportCareAreaButton from "~/features/training-mode/components/ImportCareAreaButton";

const ImportCareAreaButtonSpy = vi.spyOn(
	ImportCareAreaButton,
	"ImportCareAreaButton",
);
ImportCareAreaButtonSpy.mockReturnValue(
	<div data-testid="import-care-area-button">ImportCareAreaButton</div>,
);

describe("BulkImport", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("Fieldset legend と ImportCareAreaButton が表示される", () => {
		// Arrange: 子コンポーネントは外部でモック済み

		// Act: コンポーネントをレンダリング
		const { container } = render(<BulkImport />);

		// Assert: Fieldset と Legend が存在し正しいテキストであること
		const fieldset = container.querySelector("fieldset");
		expect(fieldset).toBeTruthy();
		const legend = fieldset?.querySelector("legend");
		expect(legend).toBeTruthy();
		expect(legend?.textContent).toBe(" Bulk Import ");

		// Assert: ImportCareAreaButton が表示されること
		expect(ImportCareAreaButtonSpy).toHaveBeenCalled();
	});
});
