import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { RESULT_VIEWER_PATH } from "~/config";

const { AllotmentMock, AllotmentPaneMock } = vi.hoisted(() => ({
	AllotmentMock: vi.fn(
		(props: {
			children?: React.ReactNode;
			onChange?: (sizes: number[]) => void;
			[key: string]: unknown;
		}) => {
			const { children } = props;
			return <div>{children}</div>;
		},
	),
	AllotmentPaneMock: vi.fn(
		(props: { children?: React.ReactNode; [key: string]: unknown }) => (
			<div>{props.children}</div>
		),
	),
}));

vi.mock("allotment", () => ({
	Allotment: Object.assign(AllotmentMock, {
		Pane: AllotmentPaneMock,
	}),
}));

import type React from "react";
import * as InfoAndDefect from "~/features/info-and-defect/layouts/InfoAndDefect";
import * as useMapAreaSize from "~/features/map/hooks/useMapAreaSize";
import * as MapArea from "~/features/map/layouts/MapArea";
import * as useImageViewProp from "~/features/misc/hooks/useImageViewProp";
import * as useResultName from "~/features/misc/hooks/useResultName";
import ResultViewer from "~/features/misc/layouts/ResultViewer";
import * as recipeApi from "~/features/recipe/api";
import * as useResultViewerCommonParamModule from "~/features/s-fov-image/hooks/useResultViewerCommonParam";
import * as SFovImage from "~/features/s-fov-image/layouts/SFovImage";
import * as useFovList from "~/features/s-fov-list/hooks/useFovList";
import * as SFovList from "~/features/s-fov-list/layouts/SFovList";
import * as UserMenuBar from "~/features/users/layouts/UserMenuBar";

const useResultNameSpy = vi.spyOn(useResultName, "useResultName");
const resultName = "testResult";
const toolData = "toolData";
const setResultName = vi.fn();

const setMapAreaWidth = vi.fn();
const useMapAreaSizeSpy = vi.spyOn(useMapAreaSize, "useMapAreaSize");
useMapAreaSizeSpy.mockReturnValue({
	mapAreaWidth: 300,
	mapAreaHeight: 800,
	setMapAreaWidth: setMapAreaWidth,
	setMapAreaHeight: vi.fn(),
	calcAndSetMapAreaHeight: vi.fn(),
});

const setFetchedFovList = vi.fn();
const useSetSFovListSpy = vi.spyOn(useFovList, "useSetSFovList");
useSetSFovListSpy.mockReturnValue({
	setPagination: vi.fn(),
	sort: [],
	setSort: vi.fn(),
	columnVisibilityModel: undefined,
	setColumnVisibilityModel: vi.fn(),
	setSelectedFovImageId: vi.fn(),
	setSelectedFovImageIdForTraining: vi.fn(),
	setFetchedFovList: setFetchedFovList,
	setFovList: vi.fn(),
});

const setCommonParam = vi.fn();
const useInitResultViewerCommonParamSpy = vi.spyOn(
	useResultViewerCommonParamModule,
	"useInitResultViewerCommonParam",
);
useInitResultViewerCommonParamSpy.mockReturnValue(setCommonParam);

const useResultViewerCommonParamSpy = vi.spyOn(
	useResultViewerCommonParamModule,
	"useResultViewerCommonParam",
);

const setImageViewDefectAndDesign = vi.fn();
const useSetImageViewDefectAndDesignSpy = vi.spyOn(
	useImageViewProp,
	"useSetImageViewDefectAndDesign",
);
useSetImageViewDefectAndDesignSpy.mockReturnValue(setImageViewDefectAndDesign);

const hasDesignSpy = vi.spyOn(recipeApi, "hasDesign");
const isDefectInspectionSpy = vi.spyOn(recipeApi, "isDefectInspection");

const SFovListSpy = vi.spyOn(SFovList, "SFovList");
SFovListSpy.mockReturnValue(<div>SFovList</div>);
const MapAreaSpy = vi.spyOn(MapArea, "MapArea");
MapAreaSpy.mockReturnValue(<div>MapArea</div>);
const SFovImageSpy = vi.spyOn(SFovImage, "SFovImage");
SFovImageSpy.mockReturnValue(<div>SFovImage</div>);
const InfoAndDefectSpy = vi.spyOn(InfoAndDefect, "InfoAndDefect");
InfoAndDefectSpy.mockReturnValue(<div>InfoAndDefect</div>);
const UserMenuBarSpy = vi.spyOn(UserMenuBar, "UserMenuBar");
UserMenuBarSpy.mockReturnValue(<div>UserMenuBar</div>);

const mockCommonParam = {
	fileID: "test_file_id",
	version: 1,
	revision: 0,
	comment: "test recipe",
	jobType: "D2D" as const,
	numDefects: 10,
	design: {
		enabled: true,
		designType: "Imported" as const,
	},
	outputDesignBasedDefectCoords: false,
	upload: [],
};

describe("ResultViewer", () => {
	afterEach(() => {
		cleanup();
		useResultNameSpy.mockReset();
		useResultViewerCommonParamSpy.mockReset();
		hasDesignSpy.mockReset();
		isDefectInspectionSpy.mockReset();
		vi.clearAllMocks();
	});

	test("URLのresultNameが空の場合", async () => {
		// Arrange
		Object.defineProperty(window, "location", {
			value: {
				href: "",
				pathname: `${RESULT_VIEWER_PATH}/${""}`,
				search: "",
				hostname: "",
			},
			writable: true,
		});
		hasDesignSpy.mockReturnValue(true);
		isDefectInspectionSpy.mockReturnValue(true);
		useResultNameSpy.mockReturnValue({
			resultName: "",
			toolData,
			setResultName,
		});
		useResultViewerCommonParamSpy.mockReturnValue({ commonParam: undefined });

		// Act
		render(<ResultViewer />);

		// Assert
		expect(document.title).toBe("Result Viewer");

		await waitFor(() => {
			expect(setFetchedFovList).not.toBeCalled();
			expect(setResultName).toHaveBeenCalledWith("");
			expect(setCommonParam).toHaveBeenCalledWith("");
		});
	});

	test("URLのresultNameが存在する場合", async () => {
		// Arrange
		Object.defineProperty(window, "location", {
			value: {
				href: "",
				pathname: `${RESULT_VIEWER_PATH}/${resultName}`,
				search: "",
				hostname: "",
			},
			writable: true,
		});
		hasDesignSpy.mockReturnValue(true);
		isDefectInspectionSpy.mockReturnValue(true);
		useResultNameSpy.mockReturnValue({
			resultName: resultName,
			toolData,
			setResultName: setResultName,
		});
		useResultViewerCommonParamSpy.mockReturnValue({ commonParam: undefined });

		// Act
		const { queryByText } = render(<ResultViewer />);

		// Assert
		expect(document.title).toBe("Result Viewer");

		expect(queryByText("SFovList")).not.toBeNull();
		expect(queryByText("MapArea")).not.toBeNull();
		expect(queryByText("SFovImage")).not.toBeNull();
		expect(queryByText("InfoAndDefect")).not.toBeNull();
		expect(queryByText("UserMenuBar")).not.toBeNull();

		expect(AllotmentMock.mock.calls[0][0]).toMatchObject({
			maxSize: 300,
			minSize: 100,
			defaultSizes: [310, 300, 965, 400],
		});
		expect(AllotmentPaneMock.mock.calls[0][0]).toMatchObject({
			maxSize: 310,
		});
		expect(AllotmentPaneMock.mock.calls[1][0]).toMatchObject({
			maxSize: Number.POSITIVE_INFINITY,
		});
		expect(AllotmentPaneMock.mock.calls[2][0]).toMatchObject({
			maxSize: 900,
		});

		await waitFor(() => {
			expect(setFetchedFovList).toHaveBeenCalled();
			expect(setResultName).toHaveBeenCalledWith(resultName);
			expect(setCommonParam).toHaveBeenCalledWith(resultName);
		});
	});

	test("sizes配列に値がある状態でhandleMapAreaWidthChangeを起動した場合", () => {
		// Arrange
		hasDesignSpy.mockReturnValue(true);
		isDefectInspectionSpy.mockReturnValue(true);
		useResultNameSpy.mockReturnValue({
			resultName,
			toolData,
			setResultName: setResultName,
		});
		useResultViewerCommonParamSpy.mockReturnValue({
			commonParam: undefined,
		});

		// Act
		render(<ResultViewer />);

		// onChangeハンドラを取得して呼び出す
		const innerAllotmentProps = AllotmentMock.mock.calls.find(
			(call) => call[0].onChange !== undefined,
		);
		expect(innerAllotmentProps).toBeDefined();
		const onChangeHandler = innerAllotmentProps?.[0].onChange;

		// Assert: onChangeを呼び出してsetMapAreaWidthが呼ばれることを確認
		if (onChangeHandler) {
			onChangeHandler([500]);
			expect(setMapAreaWidth).toHaveBeenCalledWith(500);
		}
	});

	test("sizes配列が空の状態でhandleMapAreaWidthChangeを起動した場合", () => {
		// Arrange
		hasDesignSpy.mockReturnValue(true);
		isDefectInspectionSpy.mockReturnValue(true);
		useResultNameSpy.mockReturnValue({
			resultName,
			toolData,
			setResultName: setResultName,
		});
		useResultViewerCommonParamSpy.mockReturnValue({
			commonParam: undefined,
		});

		// Act
		render(<ResultViewer />);

		// onChangeハンドラを取得して呼び出す
		const innerAllotmentProps = AllotmentMock.mock.calls.find(
			(call) => call[0].onChange !== undefined,
		);
		expect(innerAllotmentProps).toBeDefined();
		const onChangeHandler = innerAllotmentProps?.[0].onChange;

		// Act: 空配列で呼び出す
		if (onChangeHandler) {
			onChangeHandler([]);
		}

		// Assert: 呼ばれていないこと
		expect(setMapAreaWidth).not.toHaveBeenCalled();
	});

	test("init.currentがtrueの場合", async () => {
		// Arrange
		const expectedHasDesign = true;
		const expectedIsDefectInspection = true;
		hasDesignSpy.mockReturnValue(expectedHasDesign);
		isDefectInspectionSpy.mockReturnValue(expectedIsDefectInspection);
		useResultNameSpy.mockReturnValue({
			resultName,
			toolData,
			setResultName: setResultName,
		});
		useResultViewerCommonParamSpy.mockReturnValue({
			commonParam: mockCommonParam,
		});

		// Act: 初回レンダリング
		const { rerender } = render(<ResultViewer />);

		// Assert: 初回レンダリングで呼ばれる
		await waitFor(() => {
			expect(setImageViewDefectAndDesign).toHaveBeenCalledWith(
				expectedHasDesign,
				expectedIsDefectInspection,
			);
		});

		// Arrange: useEffectを再度発火させるためにcommonParamを変更
		useResultViewerCommonParamSpy.mockReturnValue({ commonParam: { ...mockCommonParam, fileID: "another_id" } });
		setImageViewDefectAndDesign.mockClear();

		// Act: 2回目のレンダリング
		rerender(<ResultViewer />);

		// Assert: 2回目ではinit.currentがtrueのため呼ばれない
		await waitFor(() => {
			expect(setImageViewDefectAndDesign).not.toHaveBeenCalled();
		});
	});

	test("init.currentがfalseかつcommonParamがundefinedの場合", () => {
		// Arrange
		hasDesignSpy.mockReturnValue(true);
		isDefectInspectionSpy.mockReturnValue(true);
		useResultNameSpy.mockReturnValue({
			resultName,
			toolData,
			setResultName: setResultName,
		});
		useResultViewerCommonParamSpy.mockReturnValue({
			commonParam: undefined,
		});

		// Act
		render(<ResultViewer />);

		// Assert: commonParamがundefinedの場合、setImageViewDefectAndDesignは呼ばれない
		expect(setImageViewDefectAndDesign).not.toHaveBeenCalled();
	});

	test("init.currentがfalseかつcommonParamが存在する場合", async () => {
		// Arrange
		const expectedHasDesign = true;
		const expectedIsDefectInspection = true;
		hasDesignSpy.mockReturnValue(expectedHasDesign);
		isDefectInspectionSpy.mockReturnValue(expectedIsDefectInspection);
		useResultNameSpy.mockReturnValue({
			resultName,
			toolData,
			setResultName: setResultName,
		});
		useResultViewerCommonParamSpy.mockReturnValue({
			commonParam: mockCommonParam,
		});

		// Act
		render(<ResultViewer />);

		// Assert
		await waitFor(() => {
			expect(setImageViewDefectAndDesign).toHaveBeenCalledWith(
				expectedHasDesign,
				expectedIsDefectInspection,
			);
		});
	});

	test("hasDesignとisDefectInspectionがfalseの場合", async () => {
		// Arrange
		const expectedHasDesign = false;
		const expectedIsDefectInspection = false;
		hasDesignSpy.mockReturnValue(expectedHasDesign);
		isDefectInspectionSpy.mockReturnValue(expectedIsDefectInspection);
		useResultNameSpy.mockReturnValue({
			resultName,
			toolData,
			setResultName: setResultName,
		});
		useResultViewerCommonParamSpy.mockReturnValue({
			commonParam: mockCommonParam,
		});

		// Act
		render(<ResultViewer />);

		// Assert
		await waitFor(() => {
			expect(setImageViewDefectAndDesign).toHaveBeenCalledWith(false, false);
		});
	});
});
