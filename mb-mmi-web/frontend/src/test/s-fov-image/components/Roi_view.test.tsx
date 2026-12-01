import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import type { DefectRecord } from "~/features/defect-list/types";
import * as useDefectDisplay from "~/features/display-setting/hooks/useDefectDisplay";
import type { DefectDisplayRow } from "~/features/display-setting/types";
import * as useDefect from "~/features/info-and-defect/hooks/useDefect";
import * as useRoiViewProp from "~/features/misc/hooks/useImageViewProp";
import { Roi } from "~/features/s-fov-image/components/Roi";
import * as useReviewModal from "~/features/training-mode-sfov-view/hooks/useReviewModal";

const defectList: DefectRecord[] = [
	{
		defectId: 1,
		topLeftX: 2470,
		topLeftY: 4156,
		bottomRightX: 2490,
		bottomRightY: 4239,
		abnormality: 8.482,
		defectClass: 0,
		gray: 211,
		grayDiff: 67,
		layers: [],
		width: 42,
		height: 168,
		caughtBy: 1,
		src: "sfov-thumbnail-clip.png",
		coordX: 254524,
		coordY: 3689585,
		chipX: 4,
		chipY: 0,
		mFOVno: 1,
		sFOVno: 1,
		defectNo: 1,
		area: 1,
	},
	{
		defectId: 2,
		topLeftX: 2458,
		topLeftY: 4157,
		bottomRightX: 2466,
		bottomRightY: 4232,
		abnormality: 7.581,
		defectClass: 0,
		gray: 129,
		grayDiff: -84,
		layers: [],
		width: 18,
		height: 152,
		caughtBy: 2,
		src: "sfov-thumbnail-clip.png",
		chipX: 4,
		chipY: 0,
		coordX: 254524,
		coordY: 3689585,
		mFOVno: 1,
		sFOVno: 1,
		defectNo: 2,
		area: 1,
	},
	{
		defectId: 3,
		topLeftX: 6062,
		topLeftY: 2178,
		bottomRightX: 6063,
		bottomRightY: 2180,
		abnormality: 5.757,
		defectClass: 0,
		gray: 143,
		grayDiff: -64,
		layers: [],
		width: 4,
		height: 6,
		caughtBy: 3,
		src: "sfov-thumbnail-clip.png",
		chipX: 4,
		chipY: 0,
		coordX: 254524,
		coordY: 3689585,
		mFOVno: 1,
		sFOVno: 1,
		defectNo: 3,
		area: 1,
	},
	{
		defectId: 4,
		topLeftX: 2461,
		topLeftY: 4234,
		bottomRightX: 2462,
		bottomRightY: 4235,
		abnormality: 6.205,
		defectClass: 0,
		gray: 144,
		grayDiff: -69,
		layers: [],
		width: 4,
		height: 4,
		caughtBy: 4,
		src: "sfov-thumbnail-clip.png",
		chipX: 4,
		chipY: 0,
		coordX: 254524,
		coordY: 3689585,
		mFOVno: 1,
		sFOVno: 1,
		defectNo: 4,
		area: 1,
	},
	{
		defectId: 5,
		topLeftX: 6072,
		topLeftY: 2157,
		bottomRightX: 6073,
		bottomRightY: 2158,
		abnormality: 6.194,
		defectClass: 0,
		gray: 196,
		grayDiff: 61,
		layers: [],
		width: 4,
		height: 4,
		caughtBy: 5,
		src: "sfov-thumbnail-clip.png",
		chipX: 4,
		chipY: 0,
		coordX: 254524,
		coordY: 3689585,
		mFOVno: 2,
		sFOVno: 9,
		defectNo: 5,
		area: 1,
	},
];
const filteredDefects = defectList.slice(1, 3);
const selectedDefect: DefectRecord = defectList[0];

const width = 500;
const height = 500;
const scale = 0.2;

const useRoiViewPropSpy = vi.spyOn(useRoiViewProp, "useRoiViewProp");
const useDefectDisplaySpy = vi.spyOn(useDefectDisplay, "useDefectDisplay");
const useReviewModalSpy = vi.spyOn(useReviewModal, "useReviewModal");
const useDefectSpy = vi.spyOn(useDefect, "useDefect");

const defectDisplayRowList: DefectDisplayRow[] = [
	{ filterNo: 0, name: "Necking", color: "#00000F" },
	{ filterNo: 1, name: "Bridging", color: "#0000FF" },
	{ filterNo: 2, name: "Missing", color: "#000FFF" },
];

const defaultUseReviewModal = {
	isReviewModalOpen: false,
	setReviewModalOpen: vi.fn(),
	isReviewModalDisabled: false,
};

const defaultUseDefectDisplay = {
	defectDisplayRowList,
	selectedDefectDisplayNo: 0,
	setSelectedDefectDisplayNo: vi.fn(),
	formatCaughtBy: vi.fn(),
};

function makeUseDefectMock(
	overrides?: Partial<ReturnType<typeof useDefect.useDefect>>,
) {
	return {
		total: 0,
		defectList,
		selectedDefect,
		filteredDefects,
		setSelectedDefect: vi.fn(),
		setFilteredDefects: vi.fn(),
		updateTestRunDefect: vi.fn(),
		setDefect: vi.fn(),
		...overrides,
	};
}

describe("Roi Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("描画確認 showRoi=false（ROI非表示）", () => {
		// Arrange
		useRoiViewPropSpy.mockReturnValue({ showRoi: false });
		useDefectDisplaySpy.mockReturnValue(defaultUseDefectDisplay);
		useReviewModalSpy.mockReturnValue(defaultUseReviewModal);
		useDefectSpy.mockReturnValue(makeUseDefectMock());

		// Act
		const { container } = render(
			<Roi
				top={0}
				left={0}
				width={width}
				height={height}
				scale={scale}
				zIndex={10}
			/>,
		);

		// Assert
		expect(container.firstChild).toBeNull();
	});

	test("描画確認 showRoi=true, isReviewModalOpen=false（filteredDefects + selectedDefect 表示）", () => {
		// Arrange
		useRoiViewPropSpy.mockReturnValue({ showRoi: true });
		useDefectDisplaySpy.mockReturnValue(defaultUseDefectDisplay);
		useReviewModalSpy.mockReturnValue(defaultUseReviewModal);
		useDefectSpy.mockReturnValue(makeUseDefectMock());

		// Act
		const { container } = render(
			<Roi
				top={0}
				left={0}
				width={width}
				height={height}
				scale={scale}
				zIndex={10}
			/>,
		);

		// Assert: Roi ルート要素(div)のスタイルを確認
		const roiContainer = container.firstChild as HTMLElement;
		expect(roiContainer).not.toBeNull();
		expect(roiContainer.style.position).toBe("absolute");
		expect(roiContainer.style.top).toBe("0px");
		expect(roiContainer.style.left).toBe("0px");
		expect(roiContainer.style.width).toBe(`${width * scale}px`);
		expect(roiContainer.style.height).toBe(`${height * scale}px`);
		expect(roiContainer.style.zIndex).toBe("10");

		// Assert: filteredDefects（2個）+ selectedDefect（1個）= 3個の 欠陥領域(div)（RoiDefects / defectToDiv が生成）
		const roiBoxes = Array.from(roiContainer.children) as HTMLElement[];
		expect(roiBoxes.length).toBe(3);

		// Assert: selectedDefect（gold色）が表示される
		const goldBox = roiBoxes.find((box) => box.style.borderColor === "gold");
		expect(goldBox).toBeDefined();
		expect(goldBox?.style.width).toBe("80px");
		expect(goldBox?.style.height).toBe("80px");

		// Assert: 非選択の欠陥ボックスのスタイル検証
		const normalBoxes = roiBoxes.filter(
			(box) => box.style.borderColor !== "gold",
		);
		expect(normalBoxes.length).toBe(2);
		// 順序は filteredDefects の順なので、それぞれの caughtBy に紐づく色を確認
		expect(normalBoxes[0].style.borderColor.toLowerCase()).toBe(
			defectDisplayRowList[filteredDefects[0].caughtBy - 1].color.toLowerCase(),
		);
		expect(normalBoxes[1].style.borderColor.toLowerCase()).toBe(
			defectDisplayRowList[filteredDefects[1].caughtBy - 1].color.toLowerCase(),
		);
		// サイズ・枠線幅・pointerEvents の確認
		for (const b of normalBoxes) {
			expect(b.style.width).toBe("100px");
			expect(b.style.height).toBe("100px");
			expect(b.style.borderWidth).toBe("5px");
			expect(b.style.pointerEvents).toBe("none");
		}
	});

	test("描画確認 showRoi=true, isReviewModalOpen=false, selectedDefectなし（filteredDefects のみ表示）", () => {
		// Arrange
		useRoiViewPropSpy.mockReturnValue({ showRoi: true });
		useDefectDisplaySpy.mockReturnValue(defaultUseDefectDisplay);
		useReviewModalSpy.mockReturnValue(defaultUseReviewModal);
		useDefectSpy.mockReturnValue(
			makeUseDefectMock({ selectedDefect: undefined }),
		);

		// Act
		const { container } = render(
			<Roi
				top={0}
				left={0}
				width={width}
				height={height}
				scale={scale}
				zIndex={10}
			/>,
		);

		// Assert: Roi ルート要素(div)が表示されている
		const roiContainer = container.firstChild as HTMLElement;
		expect(roiContainer).not.toBeNull();

		// Assert: filteredDefectsのみの2個の 欠陥領域(div)（selectedDefectはなし）
		const roiBoxes = Array.from(roiContainer.children) as HTMLElement[];
		expect(roiBoxes.length).toBe(2);

		// Assert: gold色のボックス（selectedDefect）は表示されない
		const goldBox = roiBoxes.find((box) => box.style.borderColor === "gold");
		expect(goldBox).toBeUndefined();

		// 非選択の欠陥ボックスの詳細検証
		expect(roiBoxes[0].style.borderColor.toLowerCase()).toBe(
			defectDisplayRowList[filteredDefects[0].caughtBy - 1].color.toLowerCase(),
		);
		expect(roiBoxes[1].style.borderColor.toLowerCase()).toBe(
			defectDisplayRowList[filteredDefects[1].caughtBy - 1].color.toLowerCase(),
		);
	});

	test("描画確認 showRoi=true, isReviewModalOpen=true（review表示：defectList 全体を表示）", () => {
		// Arrange
		useRoiViewPropSpy.mockReturnValue({ showRoi: true });
		useDefectDisplaySpy.mockReturnValue(defaultUseDefectDisplay);
		useReviewModalSpy.mockReturnValue({
			...defaultUseReviewModal,
			isReviewModalOpen: true,
		});
		useDefectSpy.mockReturnValue(makeUseDefectMock());

		// Act
		const { container } = render(
			<Roi
				top={0}
				left={0}
				width={width}
				height={height}
				scale={scale}
				zIndex={10}
			/>,
		);

		// Assert: Roi ルート要素(div)が表示されている
		const roiContainer = container.firstChild as HTMLElement;
		expect(roiContainer).not.toBeNull();

		// Assert: defectList全体（5個）+ selectedDefect（1個）= 6個
		const roiBoxes = Array.from(roiContainer.children) as HTMLElement[];
		expect(roiBoxes.length).toBe(6);

		// Assert: selectedDefect（gold色）が表示される
		const goldBox = roiBoxes.find((box) => box.style.borderColor === "gold");
		expect(goldBox).toBeDefined();

		// 非選択の欠陥ボックス（最初の数個）について色とスタイルを確認
		const nonGoldBoxes = roiBoxes.filter((b) => b.style.borderColor !== "gold");
		expect(nonGoldBoxes.length).toBe(5);
		// defectList の順に対応する色を検証（先頭3つをサンプリング）
		expect(nonGoldBoxes[0].style.borderColor.toLowerCase()).toBe(
			defectDisplayRowList[defectList[0].caughtBy - 1].color.toLowerCase(),
		);
		expect(nonGoldBoxes[1].style.borderColor.toLowerCase()).toBe(
			defectDisplayRowList[defectList[1].caughtBy - 1].color.toLowerCase(),
		);
		expect(nonGoldBoxes[2].style.borderColor.toLowerCase()).toBe(
			defectDisplayRowList[defectList[2].caughtBy - 1].color.toLowerCase(),
		);
	});

	test("描画確認 width/height が undefined の場合（0px）", () => {
		// Arrange
		useRoiViewPropSpy.mockReturnValue({ showRoi: true });
		useDefectDisplaySpy.mockReturnValue(defaultUseDefectDisplay);
		useReviewModalSpy.mockReturnValue(defaultUseReviewModal);
		useDefectSpy.mockReturnValue(makeUseDefectMock());

		// Act
		const { container } = render(
			<Roi top={10} left={20} scale={scale} zIndex={5} />,
		);

		// Assert
		const roiContainer = container.firstChild as HTMLElement;
		expect(roiContainer).not.toBeNull();
		expect(roiContainer.style.width).toBe("0px");
		expect(roiContainer.style.height).toBe("0px");
		expect(roiContainer.style.top).toBe("10px");
		expect(roiContainer.style.left).toBe("20px");
		expect(roiContainer.style.zIndex).toBe("5");
	});

	test("描画確認 isReviewModalOpen=false, filteredDefects が空の場合（表示なし）", () => {
		// Arrange
		useRoiViewPropSpy.mockReturnValue({ showRoi: true });
		useDefectDisplaySpy.mockReturnValue(defaultUseDefectDisplay);
		useReviewModalSpy.mockReturnValue(defaultUseReviewModal);
		useDefectSpy.mockReturnValue(
			makeUseDefectMock({ filteredDefects: [], selectedDefect: undefined }),
		);

		// Act
		const { container } = render(
			<Roi
				top={0}
				left={0}
				width={width}
				height={height}
				scale={scale}
				zIndex={10}
			/>,
		);

		// Assert: Roi ルート要素は表示されるが、欠陥領域は表示されない
		const roiContainer = container.firstChild as HTMLElement;
		expect(roiContainer).not.toBeNull();
		const roiBoxes = Array.from(roiContainer.children) as HTMLElement[];
		expect(roiBoxes.length).toBe(0);
	});

	test("描画確認 isReviewModalOpen=true, defectList が空の場合（表示なし）", () => {
		// Arrange
		useRoiViewPropSpy.mockReturnValue({ showRoi: true });
		useDefectDisplaySpy.mockReturnValue(defaultUseDefectDisplay);
		// reviewモードオン → 表示対象は defectList
		useReviewModalSpy.mockReturnValue({
			...defaultUseReviewModal,
			isReviewModalOpen: true,
		});
		useDefectSpy.mockReturnValue(
			makeUseDefectMock({
				defectList: [],
				selectedDefect: undefined,
			}),
		);

		// Act
		const { container } = render(
			<Roi
				top={0}
				left={0}
				width={width}
				height={height}
				scale={scale}
				zIndex={1}
			/>,
		);

		// Assert: コンテナは存在するが子要素が無い（描画対象なし）
		const roiContainer = container.firstChild as HTMLElement | null;
		expect(roiContainer).not.toBeNull();
		const roiBoxes = Array.from(roiContainer?.children ?? []) as HTMLElement[];
		expect(roiBoxes.length).toBe(0);
	});

	test("描画確認 scale 境界値 0 の場合（コンテナサイズ0）", () => {
		// Arrange
		useRoiViewPropSpy.mockReturnValue({ showRoi: true });
		useDefectDisplaySpy.mockReturnValue(defaultUseDefectDisplay);
		useReviewModalSpy.mockReturnValue(defaultUseReviewModal);
		useDefectSpy.mockReturnValue(makeUseDefectMock());

		// Act
		const { container } = render(
			<Roi
				top={0}
				left={0}
				width={width}
				height={height}
				scale={0}
				zIndex={10}
			/>,
		);

		// Assert: Roi ルート要素(div)のサイズが0pxになる
		const roiContainer = container.firstChild as HTMLElement;
		expect(roiContainer).not.toBeNull();
		expect(roiContainer.style.width).toBe("0px");
		expect(roiContainer.style.height).toBe("0px");
	});

	test("描画確認 defectDisplayRowList が空の場合（borderColor undefined）", () => {
		// Arrange
		useRoiViewPropSpy.mockReturnValue({ showRoi: true });
		useDefectDisplaySpy.mockReturnValue({
			...defaultUseDefectDisplay,
			defectDisplayRowList: [],
		});
		useReviewModalSpy.mockReturnValue(defaultUseReviewModal);
		useDefectSpy.mockReturnValue(makeUseDefectMock());

		// Act
		const { container } = render(
			<Roi
				top={0}
				left={0}
				width={width}
				height={height}
				scale={scale}
				zIndex={10}
			/>,
		);

		// Assert: 欠陥領域(div)は表示される（borderColorはundefined）
		const roiContainer = container.firstChild as HTMLElement;
		expect(roiContainer).not.toBeNull();
		const roiBoxes = Array.from(roiContainer.children) as HTMLElement[];
		expect(roiBoxes.length).toBe(3); // filteredDefects(2) + selectedDefect(1)
	});
});
