import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as TitleBar from "~/components/elements/TitleBar";
import * as DefectDataGrid from "~/features/info-and-defect/components/DefectDataGrid";
import { SFovViewDefect } from "~/features/info-and-defect/layouts/SFovViewDefect";

const titleBarSpy = vi.spyOn(TitleBar, "TitleBar");
titleBarSpy.mockImplementation(({ title }) => {
	return <div>TitleBar {title}</div>;
});
const defectDataGridSpy = vi.spyOn(DefectDataGrid, "DefectDataGrid");
defectDataGridSpy.mockReturnValue(<div>DefectDataGrid</div>);

describe("SFovViewDefect Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	test("SFovViewDefect 描画確認", async () => {
		render(<SFovViewDefect />);
		expect(screen.queryByText("TitleBar Defect")).not.toBeNull();
		expect(screen.queryByText("DefectDataGrid")).not.toBeNull();
	});
});
