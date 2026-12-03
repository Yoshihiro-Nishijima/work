import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as useDefectListView from "~/features/defect-list/hooks/useDefectListView";
import { IntegratedDefectDataGrid } from "~/features/defect-list/layouts/IntegratedDefectDataGrid";

import * as DefectDataGridList from "~/features/defect-list/components/DefectDataGridList";
import * as DefectDataGridThumbnail from "~/features/defect-list/components/DefectDataGridThumbnail";
import * as DefectDataGridThumbnailList from "~/features/defect-list/components/DefectDataGridThumbnailList";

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
const useDefectListViewSpy = vi.spyOn(useDefectListView, "useDefectListView");
thumbnailListSpy.mockReturnValue(<div>DefectDataGridThumbnailList</div>);

describe("IntegratedDefectDataGrid Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("IntegratedDefectDataGrid 描画確認(List)", () => {
		useDefectListViewSpy.mockReturnValue({
			setDefectListView,
			defectListView: "list",
		});
		render(<IntegratedDefectDataGrid />);
		expect(screen.queryByText("DefectDataGridList")).not.toBeNull();
		expect(listSpy).toBeCalled();
		expect(thumbnailSpy).not.toBeCalled();
		expect(thumbnailListSpy).not.toBeCalled();
	});

	test("IntegratedDefectDataGrid 描画確認(Thumbnail)", () => {
		useDefectListViewSpy.mockReturnValue({
			setDefectListView,
			defectListView: "thumbnail",
		});
		render(<IntegratedDefectDataGrid />);
		expect(screen.queryByText("DefectDataGridThumbnail")).not.toBeNull();
		expect(listSpy).not.toBeCalled();
		expect(thumbnailSpy).toBeCalled();
		expect(thumbnailListSpy).not.toBeCalled();
	});

	test("IntegratedDefectDataGrid 描画確認(ThumbnailList)", () => {
		useDefectListViewSpy.mockReturnValue({
			setDefectListView,
			defectListView: "thumbnailList",
		});
		render(<IntegratedDefectDataGrid />);
		expect(screen.queryByText("DefectDataGridThumbnailList")).not.toBeNull();
		expect(listSpy).not.toBeCalled();
		expect(thumbnailSpy).not.toBeCalled();
		expect(thumbnailListSpy).toBeCalled();
	});
});
