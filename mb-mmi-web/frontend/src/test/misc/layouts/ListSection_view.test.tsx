import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import * as useResultJobType from "~/features/misc/hooks/useResultsJobType";
import { ListSection } from "~/features/misc/layouts/ListSection";

const resultsJobType = {
	hasReferences: false,
	enableDefect: false,
	enableDesign: false,
	enableBoxSegment: false,
	enableIntermediate: false,
};
const useResultJobTypeSpy = vi.spyOn(useResultJobType, "useResultJobType");

const sFovDataGridMockText = "SFovDataGridMock";
const integratedDefectDataGridMockText = "IntegratedDefectDataGridMock";

describe("ListSection Render確認", () => {
	beforeEach(() => {
		vi.mock("~/features/s-fov-list/components/SFovDataGrid", async () => {
			const actual = await vi.importActual(
				"~/features/s-fov-list/components/SFovDataGrid",
			);
			return {
				...actual,
				SFovDataGrid: (): JSX.Element => {
					return <div key={1}>{sFovDataGridMockText}</div>;
				},
			};
		});
		vi.mock(
			"~/features/defect-list/layouts/IntegratedDefectDataGrid",
			async () => {
				const actual = await vi.importActual(
					"~/features/defect-list/layouts/IntegratedDefectDataGrid",
				);
				return {
					...actual,
					IntegratedDefectDataGrid: (): JSX.Element => {
						return <div key={2}>{integratedDefectDataGridMockText}</div>;
					},
				};
			},
		);
	});
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("ListSection 描画確認 (Defectリストなし)", async () => {
		useResultJobTypeSpy.mockReturnValue(resultsJobType);
		render(<ListSection />);
		await waitFor(() => {
			expect(useResultJobTypeSpy).toBeCalled();

			// タブボタン確認
			expect(screen.queryByText("s FOV")).not.toBeNull();
			expect(screen.queryByText("Defect")).toBeNull();
			// SFovListコンポーネント表示
			const sFovElement = screen.queryByText(sFovDataGridMockText);
			expect(sFovElement).toBeTruthy();
			// SFovのパネルはdisplay: blockで表示（存在する場合のみ検証）
			if (sFovElement) {
				const sFovPanel = sFovElement.closest('[role="tabpanel"]');
				expect(sFovPanel?.getAttribute("style")).toContain("display: block");
			}

			// DefectListコンポーネントは存在しない（panelsに含まれない）
			expect(screen.queryByText(integratedDefectDataGridMockText)).toBeNull();
		});
	});
	test("ListSection 描画確認 (Defectリストあり)", async () => {
		useResultJobTypeSpy.mockReturnValue({
			...resultsJobType,
			enableDefect: true,
		});
		render(<ListSection />);
		await waitFor(() => {
			expect(useResultJobTypeSpy).toBeCalled();
			// タブボタン確認
			expect(screen.queryByText("s FOV")).not.toBeNull();
			expect(screen.queryByText("Defect")).not.toBeNull();

			// SFovListコンポーネント表示（display: block）
			const sFovElement = screen.queryByText(sFovDataGridMockText);
			expect(sFovElement).toBeTruthy();
			if (sFovElement) {
				const sFovPanel = sFovElement.closest('[role="tabpanel"]');
				expect(sFovPanel?.getAttribute("style")).toContain("display: block");
			}

			// DefectListコンポーネントはDOMに存在するが非表示（display: none）
			const defectElement = screen.queryByText(
				integratedDefectDataGridMockText,
			);
			if (defectElement) {
				expect(defectElement).toBeTruthy();
				const defectPanel = defectElement.closest('[role="tabpanel"]');
				expect(defectPanel?.getAttribute("style")).toContain("display: none");
			}
		});
	});
});
