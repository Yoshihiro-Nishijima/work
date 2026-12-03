import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as TitleBar from "~/components/elements/TitleBar";
import * as DefectDataGrid from "~/features/info-and-defect/components/DefectDataGrid";
import * as ImageInfoDataGrid from "~/features/info-and-defect/components/ImageInfoDataGrid";
import { InfoAndDefect } from "~/features/info-and-defect/layouts/InfoAndDefect";

const titleBarSpy = vi.spyOn(TitleBar, "TitleBar");
titleBarSpy.mockImplementation(({ title }) => {
	return <div>TitleBar {title}</div>;
});
const imageInfoDataGridSpy = vi.spyOn(ImageInfoDataGrid, "ImageInfoDataGrid");
imageInfoDataGridSpy.mockReturnValue(<div>ImageInfoDataGrid</div>);
const defectDataGridSpy = vi.spyOn(DefectDataGrid, "DefectDataGrid");
defectDataGridSpy.mockReturnValue(<div>DefectDataGrid</div>);

describe("InfoAndDefect Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	test("InfoAndDefect 描画確認", () => {
		render(<InfoAndDefect />);
		expect(screen.queryByText("TitleBar ImageInfo")).not.toBeNull();
		expect(screen.queryByText("ImageInfoDataGrid")).not.toBeNull();
		expect(screen.queryByText("TitleBar Defect")).not.toBeNull();
		expect(screen.queryByText("DefectDataGrid")).not.toBeNull();
	});
});
