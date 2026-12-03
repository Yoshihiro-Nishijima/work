import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as useAnalysisDefectListView from "~/features/analysis-viewer/defect-list/hooks/useDefectListView";
import { AnalysisDefectDataGrid } from "~/features/analysis-viewer/defect-list/layouts/AnalysisDefectDataGrid";

import * as DefectDataGridList from "~/features/analysis-viewer/defect-list/components/DefectDataGridList";
import * as DefectDataGridThumbnail from "~/features/analysis-viewer/defect-list/components/DefectDataGridThumbnail";
import * as DefectDataGridThumbnailList from "~/features/analysis-viewer/defect-list/components/DefectDataGridThumbnailList";

const setDefectListView = vi.fn();

const listSpy = vi.spyOn(DefectDataGridList, "DefectDataGridList");
listSpy.mockReturnValue(<div>DefectDataGridList</div>);
const thumbnailSpy = vi.spyOn(
	DefectDataGridThumbnail,
	"DefectDataGridThumbnail",
);
thumbnailSpy.mockReturnValue(<div>DefectDataGridThumbnail</div>);
const thumbnailListSpy = vi.spyOn(
	DefectDataGridThumbnailList,
	"DefectDataGridThumbnailList",
);
const useDefectListViewSpy = vi.spyOn(useAnalysisDefectListView, "useAnalysisDefectListView");
thumbnailListSpy.mockReturnValue(<div>DefectDataGridThumbnailList</div>);

describe("AnalysisDefectDataGrid Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("AnalysisDefectDataGrid 描画確認(List)", () => {
		useDefectListViewSpy.mockReturnValue({
			setDefectListView,
			defectListView: "list",
		});
		render(<AnalysisDefectDataGrid />);
		expect(screen.queryByText("DefectDataGridList")).not.toBeNull();
		expect(listSpy).toBeCalled();
		expect(thumbnailSpy).not.toBeCalled();
		expect(thumbnailListSpy).not.toBeCalled();
	});

	test("AnalysisDefectDataGrid 描画確認(Thumbnail)", () => {
		useDefectListViewSpy.mockReturnValue({
			setDefectListView,
			defectListView: "thumbnail",
		});
		render(<AnalysisDefectDataGrid />);
		expect(screen.queryByText("DefectDataGridThumbnail")).not.toBeNull();
		expect(listSpy).not.toBeCalled();
		expect(thumbnailSpy).toBeCalled();
		expect(thumbnailListSpy).not.toBeCalled();
	});

	test("AnalysisDefectDataGrid 描画確認(ThumbnailList)", () => {
		useDefectListViewSpy.mockReturnValue({
			setDefectListView,
			defectListView: "thumbnailList",
		});
		render(<AnalysisDefectDataGrid />);
		expect(screen.queryByText("DefectDataGridThumbnailList")).not.toBeNull();
		expect(listSpy).not.toBeCalled();
		expect(thumbnailSpy).not.toBeCalled();
		expect(thumbnailListSpy).toBeCalled();
	});
});
