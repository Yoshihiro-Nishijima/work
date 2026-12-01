import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as saveDefectDisplayList from "~/features/display-setting/api/saveDefectDisplayList";
import { DefectDisplayDataGrid } from "~/features/display-setting/components/DefectDisplayDataGrid";
import * as useDefectDisplay from "~/features/display-setting/hooks/useDefectDisplay";
import type { DefectDisplayRow } from "~/features/display-setting/types";

// 外部依存ボタンコンポーネントをモック
vi.mock("~/components/elements/PrimaryButton", () => ({
	default: (props: { children: React.ReactNode; onClick?: () => void }) => (
		<button data-testid="primary-button" type="button" onClick={props.onClick}>
			{props.children}
		</button>
	),
}));

const defectDisplayRowList: DefectDisplayRow[] = [
	{ filterNo: 0, name: "Necking", color: "#00000F" },
	{ filterNo: 1, name: "Bridging", color: "#0000FF" },
	{ filterNo: 2, name: "Missing", color: "#000FFF" },
];
const selectedDefectDisplayNo: number = 0;
const setSelectedDefectDisplayNo = vi.fn();

const useDefectDisplaySpy = vi.spyOn(useDefectDisplay, "useDefectDisplay");

const saveDefectDisplayListSpy = vi.spyOn(
	saveDefectDisplayList,
	"saveDefectDisplayList",
);
saveDefectDisplayListSpy.mockResolvedValue(undefined);

describe("DefectDisplayDataGrid Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("DefectDisplayDataGrid 描画確認 データなし", async () => {
		useDefectDisplaySpy.mockReturnValue({
			defectDisplayRowList: [],
			selectedDefectDisplayNo: 0,
			setSelectedDefectDisplayNo,
			formatCaughtBy: vi.fn(),
		});

		render(<DefectDisplayDataGrid />);

		expect(screen.queryByText("Filter#")).not.toBeNull();
		expect(screen.queryByText("Name")).not.toBeNull();
		expect(screen.queryByText("Color")).not.toBeNull();
		const primary = screen.getByTestId("primary-button");
		expect(primary.textContent).toBe("Save");
		//データがないことを確認
		expect(screen.queryByText("Necking")).toBeNull();
		expect(screen.queryByText("Bridging")).toBeNull();
		expect(screen.queryByText("Missing")).toBeNull();
		expect(screen.queryByText("No rows")).not.toBeNull();
	});

	test("DefectDisplayDataGrid 描画確認 データあり", async () => {
		useDefectDisplaySpy.mockReturnValue({
			defectDisplayRowList,
			selectedDefectDisplayNo,
			setSelectedDefectDisplayNo,
			formatCaughtBy: vi.fn(),
		});

		render(<DefectDisplayDataGrid />);

		expect(screen.queryByText("Filter#")).not.toBeNull();
		expect(screen.queryByText("Name")).not.toBeNull();
		expect(screen.queryByText("Color")).not.toBeNull();
		const primary = screen.getByTestId("primary-button");
		expect(primary.textContent).toBe("Save");
		//データがあることを確認
		expect(screen.queryByText("Necking")).not.toBeNull();
		expect(screen.queryByText("Bridging")).not.toBeNull();
		expect(screen.queryByText("Missing")).not.toBeNull();
		expect(screen.queryByText("No rows")).toBeNull();
	});

	test("DefectDisplayDataGrid saveボタンクリック", async () => {
		useDefectDisplaySpy.mockReturnValue({
			defectDisplayRowList,
			selectedDefectDisplayNo,
			setSelectedDefectDisplayNo,
			formatCaughtBy: vi.fn(),
		});

		render(<DefectDisplayDataGrid />);
		const primary = screen.getByTestId("primary-button");
		expect(primary.textContent).toBe("Save");
		fireEvent.click(primary);

		expect(saveDefectDisplayListSpy).toBeCalled();
	});
});
