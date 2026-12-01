import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as TitleBar from "~/components/elements/TitleBar";
import * as DefectDataGrid from "~/features/info-and-defect/components/DefectDataGrid";
import * as DefectInfoTable from "~/features/info-and-defect/components/DefectInfoTable";
import * as TestRunImageInfoDataGrid from "~/features/info-defectinfo-defects/components/TestRunImageInfoDataGrid";
import { TestRunInfoAndDefect } from "~/features/info-defectinfo-defects/layouts/TestRunInfoAndDefect";

const testRunImageInfoDataGridSpy = vi.spyOn(
	TestRunImageInfoDataGrid,
	"TestRunImageInfoDataGrid",
);
testRunImageInfoDataGridSpy.mockReturnValue(
	<div>TestRunImageInfoDataGrid</div>,
);
const titleBarSpy = vi.spyOn(TitleBar, "TitleBar");
titleBarSpy.mockImplementation(({ title }) => {
	return <div>TitleBar {title}</div>;
});
const defectInfoTableSpy = vi.spyOn(DefectInfoTable, "DefectInfoTable");
defectInfoTableSpy.mockReturnValue(<div>DefectInfoTable</div>);
const defectDataGridSpy = vi.spyOn(DefectDataGrid, "DefectDataGrid");
defectDataGridSpy.mockReturnValue(<div>DefectDataGrid</div>);

describe("info-defectinfo-defects Render確認", () => {
	afterEach(() => {
		cleanup();
	});
	test("TestRunInfoAndDefect 描画確認", async () => {
		render(<TestRunInfoAndDefect />);
		expect(screen.queryByText("TestRunImageInfoDataGrid")).not.toBeNull();
		expect(screen.queryByText("TitleBar Defect Info")).not.toBeNull();
		expect(screen.queryByText("DefectInfoTable")).not.toBeNull();
		expect(screen.queryByText("TitleBar Defects")).not.toBeNull();
		expect(screen.queryByText("DefectDataGrid")).not.toBeNull();
	});
});
