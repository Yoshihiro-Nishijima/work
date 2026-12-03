import { Box } from "@mui/material";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { InspectionInfo } from "~/features/analysis-viewer/map/components/InspectionInfo";
import * as inspectionInfoHook from "~/features/analysis-viewer/map/hooks/useInspectionInfo";
import type { InspectionInfoValues } from "~/features/analysis-viewer/map/hooks/useInspectionInfo";

const values: InspectionInfoValues = {
	recipeName: "Recipe A",
	lotId: "LOT-1",
	waferId: "WAFER-1",
	carrierId: "CARRIER-1",
	slotNo: "1",
	scanMode: "TVx16",
	pixelSize: "4",
	clock: "20MHz",
	frame: "2",
	inspectionDieCount: "100",
	jobType: "Inspection",
	processTime: "00:01:02",
	defectCount: "3",
	defectDieCount: "2",
	defectDensity: "0.5",
	inspectionArea: "1200000",
	throughput: "32829.792 µm²/s",
};

afterEach(() => {
	cleanup();
	vi.restoreAllMocks();
});

describe("Analysis Viewer InspectionInfo", () => {
	test("3タブを均等幅にし、選択下線と共通表示高を維持する", () => {
		vi.spyOn(inspectionInfoHook, "useAnalysisInspectionInfo").mockReturnValue({
			values,
		});
		render(
			<Box data-testid="inspection-info-test-container" sx={{ width: 300 }}>
				<InspectionInfo />
			</Box>,
		);

		const panel = screen.getByTestId("inspection-info-panel");
		expect(getComputedStyle(panel).width).toBe("100%");
		expect(getComputedStyle(panel).maxWidth).toBe("100%");
		expect(getComputedStyle(panel).height).toBe("auto");
		const tabs = screen.getAllByRole("tab");
		expect(tabs).toHaveLength(3);
		for (const tab of tabs) {
			const style = getComputedStyle(tab);
			expect(style.flexGrow).toBe("1");
			expect(style.paddingLeft).toBe(style.paddingRight);
		}
		const indicator = panel.querySelector(".MuiTabs-indicator");
		expect(indicator).not.toBeNull();
		expect(getComputedStyle(indicator as HTMLElement).height).toBe("4px");
		expect(
			screen.getByTestId("inspection-info-value-recipeName").textContent,
		).toBe("Recipe A");
		expect(screen.queryByText("TVx16")).toBeNull();

		const getInfoMinHeight = (): string =>
			getComputedStyle(screen.getByTestId("inspection-info-list")).minHeight;
		const getLabelColumnWidth = (): string =>
			getComputedStyle(screen.getByTestId("inspection-info-list"))
				.gridTemplateColumns;
		expect(getLabelColumnWidth()).toContain("68px");
		const initialMinHeight = getInfoMinHeight();
		expect(initialMinHeight).toBe("120px");
		const conditionTab = screen.getByRole("tab", { name: "検査条件" });
		fireEvent.click(conditionTab);
		expect(conditionTab.getAttribute("aria-selected")).toBe("true");
		expect(getLabelColumnWidth()).toContain("180px");
		expect(screen.getByText("TVx16")).toBeTruthy();
		expect(screen.queryByTestId("inspection-info-value-recipeName")).toBeNull();
		expect(getInfoMinHeight()).toBe(initialMinHeight);

		fireEvent.click(screen.getByRole("tab", { name: "検査結果" }));
		expect(getLabelColumnWidth()).toContain("180px");
		expect(screen.getByText("3")).toBeTruthy();
		expect(screen.getByText("32829.792 µm²/s")).toBeTruthy();
		expect(screen.queryByText("TVx16")).toBeNull();
		expect(getInfoMinHeight()).toBe(initialMinHeight);
		expect(getComputedStyle(indicator as HTMLElement).height).toBe("4px");
	});

	test("長いRecipe名は値欄で折り返し、全文と共通高さを維持する", () => {
		const recipeName = "8NESD_NAKA_HR3mpix_40M_Profile-3-1_Full";
		vi.spyOn(inspectionInfoHook, "useAnalysisInspectionInfo").mockReturnValue({
			values: { ...values, recipeName },
		});
		const originalGetBoundingClientRect =
			HTMLElement.prototype.getBoundingClientRect;
		vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
			function (this: HTMLElement) {
				if (this.dataset.testid === "inspection-info-recipe-measure") {
					return new DOMRect(0, 0, 300, 60);
				}
				return originalGetBoundingClientRect.call(this);
			},
		);
		render(
			<Box sx={{ width: 300 }}>
				<InspectionInfo />
			</Box>,
		);

		const recipeValue = screen.getByTestId("inspection-info-value-recipeName");
		expect(
			getComputedStyle(screen.getByTestId("inspection-info-list"))
				.gridTemplateColumns,
		).toContain("68px");
		expect(recipeValue.getAttribute("title")).toBe(recipeName);
		expect(getComputedStyle(recipeValue).overflow).toBe("visible");
		expect(getComputedStyle(recipeValue).minHeight).toBe("40px");
		expect(getComputedStyle(recipeValue).whiteSpace).toBe("normal");
		expect(getComputedStyle(recipeValue).textAlign).toBe("right");
		const text = recipeValue.querySelector("span");
		expect(text).not.toBeNull();
		expect(text?.textContent).toBe(recipeName);
		expect(getComputedStyle(text as HTMLSpanElement).whiteSpace).toBe("normal");
		expect(getComputedStyle(text as HTMLSpanElement).display).toBe("block");
		expect(getComputedStyle(text as HTMLSpanElement).overflowWrap).toBe(
			"anywhere",
		);
		expect(getComputedStyle(text as HTMLSpanElement).textOverflow).not.toBe(
			"ellipsis",
		);
		expect(
			screen.getByTestId("inspection-info-label-recipeName").textContent,
		).toBe("Recipe名");
		expect(
			getComputedStyle(screen.getByTestId("inspection-info-value-lotId"))
				.overflow,
		).toBe("hidden");

		const sharedMinHeight = getComputedStyle(
			screen.getByTestId("inspection-info-list"),
		).minHeight;
		expect(sharedMinHeight).toBe("140px");
		fireEvent.click(screen.getByRole("tab", { name: "検査条件" }));
		expect(
			getComputedStyle(screen.getByTestId("inspection-info-list"))
				.gridTemplateColumns,
		).toContain("180px");
		expect(
			getComputedStyle(screen.getByTestId("inspection-info-list")).minHeight,
		).toBe(sharedMinHeight);
		fireEvent.click(screen.getByRole("tab", { name: "検査結果" }));
		expect(
			getComputedStyle(screen.getByTestId("inspection-info-list"))
				.gridTemplateColumns,
		).toContain("180px");
		expect(
			getComputedStyle(screen.getByTestId("inspection-info-list")).minHeight,
		).toBe(sharedMinHeight);
	});
});
