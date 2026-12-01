import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as DefectDisplayDataGrid from "~/features/display-setting/components/DefectDisplayDataGrid";
import { DisplaySetting } from "~/features/display-setting/layouts/DisplaySetting";

const defectDisplayDataGridSpy = vi.spyOn(
	DefectDisplayDataGrid,
	"DefectDisplayDataGrid",
);
defectDisplayDataGridSpy.mockReturnValue(<div>DefectDisplayDataGrid</div>);

describe("DisplaySetting Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("DisplaySetting 描画確認", () => {
		render(<DisplaySetting />);

		expect(screen.queryByText("Display Setting")).not.toBeNull();
		expect(screen.queryByText("DefectDisplayDataGrid")).not.toBeNull();
		expect(defectDisplayDataGridSpy).toHaveBeenCalled();
	});
});
