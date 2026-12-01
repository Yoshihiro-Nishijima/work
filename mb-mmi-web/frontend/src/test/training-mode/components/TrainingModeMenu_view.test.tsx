import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as useReviewModal from "~/features/training-mode-sfov-view/hooks/useReviewModal";

const AllotmentMock = vi.fn();
const AllotmentPaneMock = vi.fn();

vi.mock("allotment", () => {
	const AllotmentComponent = (props: {
		vertical?: boolean;
		children?: React.ReactNode;
	}) => {
		AllotmentMock(props);
		return <div data-testid="allotment-mock">{props.children}</div>;
	};
	AllotmentComponent.Pane = (props: {
		minSize?: number;
		maxSize?: number;
		children?: React.ReactNode;
	}) => {
		AllotmentPaneMock(props);
		return <div data-testid="allotment-pane-mock">{props.children}</div>;
	};
	return { Allotment: AllotmentComponent };
});

// useMapAreaInfo モジュール全体をモックして定数も制御
vi.mock("~/features/integrated-viewer-map/hooks/useMapAreaInfo", () => ({
	INTEGRATED_VIEWER_MAP_TITLEBAR_HEIGHT: 34,
}));

import * as TitleBar from "~/components/elements/TitleBar";
import * as useMapAreaInfoModule from "~/features/integrated-viewer-map/hooks/useMapAreaInfo";
import * as SFovDataGridForTraining from "~/features/s-fov-list/components/SFovDataGridForTraining";
import * as SFovDataGridForTrainingReview from "~/features/s-fov-list/components/SFovDataGridForTrainingReview";
import * as BulkImport from "~/features/training-mode/components/BulkImport";
import { TrainingModeMenu } from "~/features/training-mode/components/TrainingModeMenu";

const TitleBarSpy = vi.spyOn(TitleBar, "TitleBar");
TitleBarSpy.mockReturnValue(<div>TitleBar</div>);

const BulkImportSpy = vi.spyOn(BulkImport, "BulkImport");
BulkImportSpy.mockReturnValue(<div>BulkImport</div>);

const useReviewModalSpy = vi.spyOn(useReviewModal, "useReviewModal");
const setReviewModalOpen = vi.fn();
const defaultUseReviewModalParam = {
	isReviewModalOpen: false,
	setReviewModalOpen,
	isReviewModalDisabled: false,
};

const SFovDataGridForTrainingSpy = vi.spyOn(
	SFovDataGridForTraining,
	"SFovDataGridForTraining",
);
SFovDataGridForTrainingSpy.mockReturnValue(<div>SFovDataGridForTraining</div>);

const SFovDataGridForTrainingReviewSpy = vi.spyOn(
	SFovDataGridForTrainingReview,
	"SFovDataGridForTrainingReview",
);
SFovDataGridForTrainingReviewSpy.mockReturnValue(
	<div>SFovDataGridForTrainingReview</div>,
);

// TrainingModeMenu.tsx 内の定数
const SFOV_LIST_HEADER_HEIGHT = 24;
const BULK_IMPORT_HEADER_HEIGHT = 70;

describe("TrainingModeMenu", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		useReviewModalSpy.mockReset();
	});

	test("isReviewModalOpen が false の場合 SFovDataGridForTraining が表示される", () => {
		// Arrange
		useReviewModalSpy.mockReturnValue(defaultUseReviewModalParam);

		// Act
		render(<TrainingModeMenu />);

		// Assert
		expect(AllotmentMock).toHaveBeenCalledTimes(1);
		expect(AllotmentMock).toHaveBeenCalledWith({
			vertical: true,
			children: expect.anything(),
		});

		expect(AllotmentPaneMock).toHaveBeenCalledTimes(2);
		expect(AllotmentPaneMock).toHaveBeenNthCalledWith(1,{
			minSize: BULK_IMPORT_HEADER_HEIGHT,
			maxSize: BULK_IMPORT_HEADER_HEIGHT,
			children: expect.anything(),
		});

		expect(BulkImportSpy).toHaveBeenCalled();
		expect(TitleBarSpy).toHaveBeenCalledWith(
			expect.objectContaining({ title: "sFOV List" }),
			{},
		);

		expect(SFovDataGridForTrainingSpy).toHaveBeenCalledWith(
			expect.objectContaining({
				height: `calc(100% - ${useMapAreaInfoModule.INTEGRATED_VIEWER_MAP_TITLEBAR_HEIGHT}px - ${BULK_IMPORT_HEADER_HEIGHT}px - ${SFOV_LIST_HEADER_HEIGHT}px)`,
				isGetResultsRecord: true,
			}),
			{},
		);
		expect(SFovDataGridForTrainingReviewSpy).not.toHaveBeenCalled();
	});

	test("isReviewModalOpen が true の場合 SFovDataGridForTrainingReview が表示される", () => {
		// Arrange
		useReviewModalSpy.mockReturnValue({
			...defaultUseReviewModalParam,
			isReviewModalOpen: true,
		});

		// Act
		render(<TrainingModeMenu />);

		// Assert
		expect(AllotmentMock).toHaveBeenCalledTimes(1);
		expect(AllotmentMock).toHaveBeenCalledWith({
			vertical: true,
			children: expect.anything(),
		});

		expect(AllotmentPaneMock).toHaveBeenCalledTimes(2);
		expect(AllotmentPaneMock).toHaveBeenNthCalledWith(1,{
			minSize: BULK_IMPORT_HEADER_HEIGHT,
			maxSize: BULK_IMPORT_HEADER_HEIGHT,
			children: expect.anything(),
		});

		expect(BulkImportSpy).toHaveBeenCalled();
		expect(TitleBarSpy).toHaveBeenCalledWith(
			expect.objectContaining({ title: "Training List" }),
			{},
		);

		expect(SFovDataGridForTrainingReviewSpy).toHaveBeenCalledWith(
			expect.objectContaining({
				height: `calc(100% - ${useMapAreaInfoModule.INTEGRATED_VIEWER_MAP_TITLEBAR_HEIGHT}px - ${useMapAreaInfoModule.INTEGRATED_VIEWER_MAP_TITLEBAR_HEIGHT}px - ${BULK_IMPORT_HEADER_HEIGHT}px - ${SFOV_LIST_HEADER_HEIGHT}px)`,
				isGetResultsRecord: true,
			}),
			{},
		);
		expect(SFovDataGridForTrainingSpy).not.toHaveBeenCalled();
	});
});
