import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as TitleBar from "~/components/elements";
import * as Defect from "~/features/s-fov-list/components/Defect";
import * as SFovDataGrid from "~/features/s-fov-list/components/SFovDataGrid";
import { SFovList } from "~/features/s-fov-list/layouts/SFovList";

const TitleBarSpy = vi.spyOn(TitleBar, "TitleBar");
TitleBarSpy.mockReturnValue(<div data-testid="title-bar">TitleBar</div>);
const DefectSpy = vi.spyOn(Defect, "Defect");
DefectSpy.mockReturnValue(<div data-testid="defect">Defect</div>);
const SFovDataGridSpy = vi.spyOn(SFovDataGrid, "SFovDataGrid");
SFovDataGridSpy.mockReturnValue(
	<div data-testid="sfov-datagrid">SFovDataGrid</div>,
);

describe("SFovList", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	describe("初期表示", () => {
		test("各コンポーネントが表示される", () => {
			// Arrange - Act
			render(<SFovList />);

			// Assert
			expect(screen.queryByTestId("defect")).not.toBeNull();
			expect(DefectSpy).toHaveBeenCalled();
			expect(screen.queryByTestId("title-bar")).not.toBeNull();
			expect(TitleBarSpy).toHaveBeenCalledWith(
				{
					title: "s FOV list",
					sx: { height: 24 },
				},
				{},
			);
			expect(screen.queryByTestId("sfov-datagrid")).not.toBeNull();
			expect(SFovDataGridSpy).toHaveBeenCalledWith(
				{
					height: "calc(100% - 58px)",
					isGetResultsRecord: true,
				},
				{},
			);
		});
	});
});
