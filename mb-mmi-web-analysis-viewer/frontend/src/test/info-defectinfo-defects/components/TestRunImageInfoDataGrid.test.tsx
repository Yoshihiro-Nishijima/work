import { cleanup, render } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import type { StyledTableInfo } from "~/components/elements";
import * as StyledTable from "~/components/elements";
import { TestRunImageInfoDataGrid } from "~/features/info-defectinfo-defects/components/TestRunImageInfoDataGrid";
import * as useTestRunState from "~/features/recipe/hooks";
import fovinfo from "~/mocks/fovinfo.json";

const styledTableSpy = vi.spyOn(StyledTable, "StyledTable");

const rowHeight = 20;
const tableHeight = 8 * (rowHeight + 12) + 2;

const testRunId = "1";
const testRunImageInfoTable: StyledTableInfo[] = [
	{ item: "Image No", value: fovinfo[1].imageNo },
	{ item: "mFOV No", value: fovinfo[1].mfovNo },
	{ item: "sFOV No", value: fovinfo[1].sfovNo },
	{ item: "Area No", value: fovinfo[1].areaNo },
	{ item: "Chip", value: `${fovinfo[1].chipX}, ${fovinfo[1].chipY}` },
	{ item: "nm / pixel", value: fovinfo[1].pixelSize },
];

describe("TestRunImageInfoDataGrid Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("TestRunImageInfoDataGrid 表示確認(fovあり)", async () => {
		const useTestRunStateSpy = vi.spyOn(useTestRunState, "useTestRunState");
		useTestRunStateSpy.mockReturnValue({ testRunId, sFov: fovinfo[1] });

		const { container } = render(<TestRunImageInfoDataGrid />);

		expect(useTestRunStateSpy).toBeCalledTimes(1);

		// Box コンポーネントの height 検証
		const box = container.querySelector(".MuiBox-root");
		expect(box).not.toBeNull();
		const boxStyle = window.getComputedStyle(box as Element);
		expect(boxStyle.height).toBe(`${tableHeight}px`);
		expect(boxStyle.overflow).toBe("auto");

		const styledTable = styledTableSpy.mock.calls[0][0];
		expect(styledTable.dataList).toStrictEqual(testRunImageInfoTable);
	});

	test("TestRunImageInfoDataGrid 表示確認(fovなし)", async () => {
		const useTestRunStateSpy = vi.spyOn(useTestRunState, "useTestRunState");
		useTestRunStateSpy.mockReturnValue({ testRunId, sFov: undefined });

		const { container } = render(<TestRunImageInfoDataGrid />);

		expect(useTestRunStateSpy).toBeCalledTimes(1);

		// Box コンポーネントの height 検証
		const box = container.querySelector(".MuiBox-root");
		expect(box).not.toBeNull();
		const boxStyle = window.getComputedStyle(box as Element);
		expect(boxStyle.height).toBe(`${tableHeight}px`);
		expect(boxStyle.overflow).toBe("auto");

		const styledTable = styledTableSpy.mock.calls[0][0];
		expect(styledTable.dataList).toStrictEqual([]);
	});
});
