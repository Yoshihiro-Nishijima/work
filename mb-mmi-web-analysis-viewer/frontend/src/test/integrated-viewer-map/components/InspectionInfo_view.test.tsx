import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { InspectionInfo } from "~/features/integrated-viewer-map/components/InspectionInfo";
import * as inspectionInfoHook from "~/features/integrated-viewer-map/hooks/useInspectionInfo";
import type { InspectionInfoValues } from "~/features/integrated-viewer-map/hooks/useInspectionInfo";

const values: InspectionInfoValues = {
	recipeName: "Recipe A",
	lotId: "LOT-1",
	waferId: "",
	carrierId: "",
	slotNo: "0",
	scanMode: "TVx16",
	pixelSize: "4",
	clock: "",
	frame: "0",
	inspectionDieCount: "",
	jobType: "Inspection",
	processTime: "00:01:02",
	defectCount: "0",
	defectDieCount: "",
	defectDensity: "0",
	inspectionArea: "1200000",
	throughput: "",
};

afterEach(() => {
	cleanup();
	vi.restoreAllMocks();
});

const expectSharedGrid = (expectedRows: number): HTMLElement => {
	const list = screen.getByTestId("inspection-info-list");
	const labels = screen.getAllByTestId(/^inspection-info-label-/);
	const values = screen.getAllByTestId(/^inspection-info-value-/);
	const items = Array.from(list.children);

	expect(getComputedStyle(list).display).toBe("grid");
	expect(getComputedStyle(list).gridTemplateColumns).toContain("180px");
	expect(getComputedStyle(list).columnGap).toBe("12px");
	expect(getComputedStyle(list).width).toBe("100%");
	expect(labels).toHaveLength(expectedRows);
	expect(values).toHaveLength(expectedRows);
	expect(items).toHaveLength(expectedRows * 2);
	for (let index = 0; index < expectedRows; index += 1) {
		expect(items[index * 2]).toBe(labels[index]);
		expect(items[index * 2 + 1]).toBe(values[index]);
		expect(labels[index].parentElement).toBe(list);
		expect(values[index].parentElement).toBe(list);
	}
	return list;
};

describe("InspectionInfo", () => {
	test("初期はRecipe情報を表示し、タブ切替で選択中の項目だけを表示する", () => {
		const displayedValues: InspectionInfoValues = {
			...values,
			waferId: "WAFER-001",
			throughput: "32,829.792 µm²/s",
		};
		vi.spyOn(inspectionInfoHook, "useInspectionInfo").mockReturnValue({
			values: displayedValues,
		});
		render(<InspectionInfo />);
		const panel = screen.getByTestId("inspection-info-panel");
		const tabsWrapper = screen.getByTestId("inspection-info-tabs");
		const tabList = screen.getByRole("tablist");
		expect(panel.contains(tabsWrapper)).toBe(true);
		expect(panel.contains(screen.getByTestId("inspection-info-list"))).toBe(true);
		expect(tabsWrapper.contains(tabList)).toBe(true);
		expect(getComputedStyle(panel).width).toBe("420px");
		expect(getComputedStyle(panel).maxWidth).toBe("100%");
		expect(getComputedStyle(panel).alignSelf).toBe("flex-end");
		expect(getComputedStyle(tabsWrapper).width).toBe("100%");
		expect(getComputedStyle(tabsWrapper).flexShrink).toBe("0");

		expect(screen.getByText("Recipe名")).toBeTruthy();
		expect(screen.getByText("Recipe A")).toBeTruthy();
		for (const label of ["LotID", "WaferID", "CarrierID", "棚番"])
			expect(screen.getByText(label)).toBeTruthy();
		expect(screen.getByTestId("inspection-info-value-waferId").textContent).toBe(
			displayedValues.waferId,
		);
		expect(screen.queryByText("光学条件")).toBeNull();
		expectSharedGrid(5);
		for (const key of ["recipeName", "lotId", "waferId", "carrierId", "slotNo"] as const) {
			expect(screen.getByTestId(`inspection-info-value-${key}`).textContent).toBe(
				displayedValues[key],
			);
		}
		expect(screen.getByTestId("inspection-info-value-carrierId").textContent).toBe("");

		fireEvent.click(screen.getByRole("tab", { name: "検査条件" }));
		expectSharedGrid(6);
		expect(screen.getByText("光学条件")).toBeTruthy();
		expect(screen.getByText("TVx16")).toBeTruthy();
		expect(screen.getByText("Pixel Size [nm/pixel]")).toBeTruthy();
		for (const label of ["Clock", "加算数（Frame）", "検査Die数", "検査方式"])
			expect(screen.getByText(label)).toBeTruthy();
		expect(screen.queryByText("検査時間")).toBeNull();
		const pixelLabel = screen.getByTestId("inspection-info-label-pixelSize");
		const frameLabel = screen.getByTestId("inspection-info-label-frame");
		expect(getComputedStyle(pixelLabel).whiteSpace).toBe("nowrap");
		expect(getComputedStyle(frameLabel).whiteSpace).toBe("nowrap");
		for (const key of [
			"scanMode",
			"pixelSize",
			"clock",
			"frame",
			"inspectionDieCount",
			"jobType",
		] as const) {
			expect(screen.getByTestId(`inspection-info-value-${key}`).textContent).toBe(
				displayedValues[key],
			);
		}
		expect(screen.getByTestId("inspection-info-value-clock").textContent).toBe("");

		fireEvent.click(screen.getByRole("tab", { name: "検査結果" }));
		expectSharedGrid(6);
		expect(screen.getByText("欠陥密度 [/mm²]")).toBeTruthy();
		expect(screen.getByText("検査面積 [µm²]")).toBeTruthy();
		for (const label of ["検査時間", "欠陥数", "欠陥Die数", "スループット"])
			expect(screen.getByText(label)).toBeTruthy();
		for (const key of [
			"processTime",
			"defectCount",
			"defectDieCount",
			"defectDensity",
			"inspectionArea",
			"throughput",
		] as const) {
			expect(screen.getByTestId(`inspection-info-value-${key}`).textContent).toBe(
				displayedValues[key],
			);
		}
		expect(screen.getByTestId("inspection-info-value-defectCount").textContent).toBe("0");
		expect(screen.getByTestId("inspection-info-value-defectDensity").textContent).toBe("0");
		expect(screen.getByTestId("inspection-info-value-inspectionArea").textContent).toBe(
			"1200000",
		);
		expect(screen.getByTestId("inspection-info-value-throughput").textContent).toBe(
			displayedValues.throughput,
		);
		const densityLabel = screen.getByTestId("inspection-info-label-defectDensity");
		const areaLabel = screen.getByTestId("inspection-info-label-inspectionArea");
		expect(getComputedStyle(densityLabel).whiteSpace).toBe("nowrap");
		expect(getComputedStyle(areaLabel).whiteSpace).toBe("nowrap");
		expect(getComputedStyle(screen.getByTestId("inspection-info-value-defectDensity")).textAlign).toBe("right");
	});

	test("未接続項目は空欄で、長い値は値側の表示領域に収める", () => {
		vi.spyOn(inspectionInfoHook, "useInspectionInfo").mockReturnValue({
			values: { ...values, recipeName: "A very long recipe name that should not widen the row" },
		});
		render(<InspectionInfo />);

		expect(screen.getByTestId("inspection-info-value-waferId").textContent).toBe("");
		expect(screen.getByTestId("inspection-info-value-carrierId").textContent).toBe("");
		const recipeValue = screen.getByTestId("inspection-info-value-recipeName");
		expect(recipeValue.getAttribute("title")).toBe(
			"A very long recipe name that should not widen the row",
		);
		expect(getComputedStyle(recipeValue).overflow).toBe("hidden");
		expect(getComputedStyle(recipeValue.firstElementChild as HTMLElement).textOverflow).toBe(
			"ellipsis",
		);
		expect(
			screen.getByTestId("inspection-info-panel").contains(recipeValue),
		).toBe(true);
	});
});