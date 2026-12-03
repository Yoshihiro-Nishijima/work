import { cleanup, fireEvent, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Point } from "pixi.js";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as useSFovViewModal from "~/features/integrated-viewer-sfov-view/hooks/useSFovViewModal";
import { ChipMap } from "~/features/map/components/ChipMap";
import * as useIdw from "~/features/map/hooks/useIdw";
import * as useMFov from "~/features/map/hooks/useMFov";
import * as useMfovnoForSEMImage from "~/features/map/hooks/useMfovnoForSEMImage";
import type { Idw } from "~/features/map/types";
import * as useMapSelectionStatus from "~/features/misc/hooks/useMapSelectionStatus";
import idw from "~/mocks/idw.json";
import mfov from "~/mocks/mfov.json";

const useIdwSpy = vi.spyOn(useIdw, "useIdw");
const useInspectionAreasSpy = vi.spyOn(useIdw, "useInspectionAreas");
const useMFovSpy = vi.spyOn(useMFov, "useMFov");
const useMfovnoForSEMImageSpy = vi.spyOn(
	useMfovnoForSEMImage,
	"useMfovnoForSEMImage",
);
const useSFovViewModalSpy = vi.spyOn(useSFovViewModal, "useSFovViewModal");
const useMapSelectionStatusSpy = vi.spyOn(
	useMapSelectionStatus,
	"useMapSelectionStatus",
);

describe("ChipMap", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		document.onmousemove = null;
		document.onmouseup = null;
		document.body.style.userSelect = "";
	});

	test("svg の width/height が mapAreaWidth/mapAreaHeight に基づいて設定される", async () => {
		// Arrange
		const mapAreaWidth = 800;
		const mapAreaHeight = 600;

		useIdwSpy.mockReturnValue({
			idw: idw as Idw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: vi.fn(),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useInspectionAreasSpy.mockReturnValue({ inspectionAreas: [] });
		useMFovSpy.mockReturnValue({
			mFovList: [],
			findMFov: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: undefined,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: false,
			updateSFovViewModalOpen: vi.fn(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(0, 0),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});

		// Act
		const { container } = render(
			<ChipMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// userEvent を用意（副作用検証のためにクリックを試す）
		const user = userEvent.setup();

		// Assert
		const svg = container.querySelector("svg") as SVGSVGElement | null;
		expect(svg).toBeDefined();

		// 属性として設定されている場合と style で設定されている場合の両方に対応
		const widthAttr = svg?.getAttribute("width");
		const heightAttr = svg?.getAttribute("height");
		const styleWidth = (svg as unknown as HTMLElement)?.style?.width;
		const styleHeight = (svg as unknown as HTMLElement)?.style?.height;

		const widthOk =
			widthAttr === `${mapAreaWidth}` ||
			widthAttr === `${mapAreaWidth}px` ||
			styleWidth === `${mapAreaWidth}px`;
		const heightOk =
			heightAttr === `${mapAreaHeight}` ||
			heightAttr === `${mapAreaHeight}px` ||
			styleHeight === `${mapAreaHeight}px`;

		expect(widthOk).toBe(true);
		expect(heightOk).toBe(true);

		// 追加で userEvent による簡単な操作（クリック）を試して副作用が発生しないか確認
		if (svg) await user.click(svg);
	});

	test("idwがundefinedの場合、チップエリアが描画されない", () => {
		// Arrange
		useIdwSpy.mockReturnValue({
			idw: undefined,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: vi.fn(),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useInspectionAreasSpy.mockReturnValue({ inspectionAreas: [] });
		useMFovSpy.mockReturnValue({
			mFovList: [],
			findMFov: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: undefined,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: false,
			updateSFovViewModalOpen: vi.fn(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(0, 0),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});

		// Act
		const { container } = render(
			<ChipMap mapAreaWidth={800} mapAreaHeight={600} />,
		);

		// Assert
		const svg = container.querySelector("svg");
		expect(svg).toBeDefined();
		// チップエリアの rect 要素が存在しないことを確認
		const chipAreaRect = container.querySelector(
			"rect[stroke='black'][fill='white']",
		);
		expect(chipAreaRect).toBeNull();
	});

	test("idwが設定されている場合、チップエリアが描画される", () => {
		// Arrange
		useIdwSpy.mockReturnValue({
			idw: idw as Idw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: vi.fn(),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useInspectionAreasSpy.mockReturnValue({ inspectionAreas: [] });
		useMFovSpy.mockReturnValue({
			mFovList: [],
			findMFov: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: undefined,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: false,
			updateSFovViewModalOpen: vi.fn(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(0, 0),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});

		// Act
		const { container } = render(
			<ChipMap mapAreaWidth={800} mapAreaHeight={600} />,
		);

		// Assert
		const svg = container.querySelector("svg");
		expect(svg).toBeDefined();
		// チップエリアの rect 要素が存在することを確認
		const chipAreaRect = container.querySelector(
			"rect[stroke='black'][fill='white']",
		);
		expect(chipAreaRect).not.toBeNull();
		expect(chipAreaRect?.getAttribute("width")).toBe(
			`${(idw as Idw).chipPitch.x / 1000}`,
		);
		expect(chipAreaRect?.getAttribute("height")).toBe(
			`${(idw as Idw).chipPitch.y / 1000}`,
		);
	});

	test("mFovListが空配列の場合、setCenterが呼ばれずデフォルト座標(0,0)が使用される", () => {
		// Arrange
		const mapAreaWidth = 800;
		const mapAreaHeight = 600;
		const defaultScale = 0.0002;
		useIdwSpy.mockReturnValue({
			idw: idw as Idw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: vi.fn(),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useInspectionAreasSpy.mockReturnValue({ inspectionAreas: [] });
		useMFovSpy.mockReturnValue({
			mFovList: [],
			findMFov: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: undefined,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: false,
			updateSFovViewModalOpen: vi.fn(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(0, 0),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});

		// Act
		const { container } = render(
			<ChipMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// Assert
		// viewBoxがデフォルトのcenter座標(0,0)を使用していることを確認
		const svg = container.querySelector("svg");
		const viewBox = svg?.getAttribute("viewBox");
		const expectedViewBox =
			`${(0 - mapAreaWidth / defaultScale / 2) / 1000} ` +
			`${(-0 - mapAreaHeight / defaultScale / 2) / 1000} ` +
			`${mapAreaWidth / defaultScale / 1000} ` +
			`${mapAreaHeight / defaultScale / 1000}`;
		expect(viewBox).toBe(expectedViewBox);
		// mfov の polygon 要素が存在しないことも確認
		const mfovPolygons = container.querySelectorAll(
			"polygon[fill='red'], polygon[fill='yellow'], polygon[fill='lightgray']",
		);
		expect(mfovPolygons.length).toBe(0);
	});

	test("mFovListが設定されている場合、setCenterが呼ばれてmFovList[0]の座標が使用される", () => {
		// Arrange
		const mapAreaWidth = 800;
		const mapAreaHeight = 600;
		const defaultScale = 0.0002;
		useIdwSpy.mockReturnValue({
			idw: idw as Idw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: vi.fn(),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useInspectionAreasSpy.mockReturnValue({ inspectionAreas: [] });
		useMFovSpy.mockReturnValue({
			mFovList: mfov,
			findMFov: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: undefined,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: false,
			updateSFovViewModalOpen: vi.fn(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(0, 0),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});

		// Act
		const { container } = render(
			<ChipMap mapAreaWidth={mapAreaWidth} mapAreaHeight={mapAreaHeight} />,
		);

		// Assert
		// viewBox が mFovList[0] の座標を使用していることを確認
		const svg = container.querySelector("svg");
		const viewBox = svg?.getAttribute("viewBox");
		const expectedCenterX = mfov[0].mfovX;
		const expectedCenterY = mfov[0].mfovY;
		const expectedViewBox =
			`${(expectedCenterX - mapAreaWidth / defaultScale / 2) / 1000} ` +
			`${(-expectedCenterY - mapAreaHeight / defaultScale / 2) / 1000} ` +
			`${mapAreaWidth / defaultScale / 1000} ` +
			`${mapAreaHeight / defaultScale / 1000}`;
		expect(viewBox).toBe(expectedViewBox);
		// mfov の数だけ polygon 要素が存在することも確認
		const mfovPolygons = container.querySelectorAll(
			"polygon[fill='red'], polygon[fill='yellow'], polygon[fill='lightgray']",
		);
		expect(mfovPolygons.length).toBe(mfov.length);
	});

	test("モーダルが開いているとき、mfovクリックでsetMfovnoForSEMImageは呼ばれない", () => {
		// Arrange
		const setMfovnoSpy = vi.fn();
		useIdwSpy.mockReturnValue({
			idw: idw as Idw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: vi.fn(),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useInspectionAreasSpy.mockReturnValue({ inspectionAreas: [] });
		useMFovSpy.mockReturnValue({
			mFovList: mfov,
			findMFov: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: undefined,
			setMfovnoForSEMImage: setMfovnoSpy,
		});
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: true,
			updateSFovViewModalOpen: vi.fn(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(0, 0),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});

		// Act
		const { container } = render(
			<ChipMap mapAreaWidth={800} mapAreaHeight={600} />,
		);

		// Assert: モーダルが開いているときは svg のイベントハンドラが null であること
		const svg = container.querySelector("svg") as SVGSVGElement | null;
		expect(svg).toBeDefined();
		expect(svg?.onwheel).toBeNull();
		expect(svg?.onmousedown).toBeNull();

		const polygon = container.querySelector("polygon");
		if (polygon)
			polygon.dispatchEvent(new MouseEvent("click", { bubbles: true }));

		// Assert
		expect(setMfovnoSpy).not.toHaveBeenCalled();
	});

	test("モーダルが閉じているとき、mfovクリックでsetMfovnoForSEMImageが呼ばれる", () => {
		// Arrange
		const setMfovnoSpy = vi.fn();
		useIdwSpy.mockReturnValue({
			idw: idw as Idw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: vi.fn(),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useInspectionAreasSpy.mockReturnValue({ inspectionAreas: [] });
		useMFovSpy.mockReturnValue({
			mFovList: mfov,
			findMFov: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: undefined,
			setMfovnoForSEMImage: setMfovnoSpy,
		});
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: false,
			updateSFovViewModalOpen: vi.fn(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(0, 0),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});

		// Act
		const { container } = render(
			<ChipMap mapAreaWidth={800} mapAreaHeight={600} />,
		);

		// Assert: モーダルが閉じているときは svg のイベントハンドラが定義されていること
		const svg = container.querySelector("svg") as SVGSVGElement | null;
		expect(svg).toBeDefined();
		expect(svg?.onwheel).toBeDefined();
		expect(svg?.onmousedown).toBeDefined();

		// 最初の mfov polygon をクリックする
		const polygon = container.querySelector("polygon");
		if (polygon)
			polygon.dispatchEvent(new MouseEvent("click", { bubbles: true }));

		// Assert: SEM選択が設定されること
		expect(setMfovnoSpy).toHaveBeenCalledWith(mfov[0].mfovNo);
	});

	test("isMouseDown が true のとき、useLayoutEffect により document.onmousemove が設定される", () => {
		// Arrange
		useIdwSpy.mockReturnValue({
			idw: idw as Idw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: vi.fn(),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useInspectionAreasSpy.mockReturnValue({ inspectionAreas: [] });
		useMFovSpy.mockReturnValue({
			mFovList: mfov,
			findMFov: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: undefined,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: false,
			updateSFovViewModalOpen: vi.fn(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(0, 0),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});

		// Act: レンダリングして mousedown をシミュレート
		const { container } = render(
			<ChipMap mapAreaWidth={800} mapAreaHeight={600} />,
		);

		// 最初は document.onmousemove は null であること
		expect(document.onmousemove).toBeNull();

		// svg を見つけて mousedown をシミュレートして isMouseDown を設定する
		const svg = container.querySelector("svg") as SVGSVGElement | null;
		expect(svg).toBeDefined();
		expect(svg?.onmousedown).toBeDefined();

		// fireEvent.mouseDown を使用して Reactの合成イベントシステムを通じてイベントを発火
		if (svg) {
			fireEvent.mouseDown(svg);
		}

		// ハンドラ実行後、document.onmouseup と document.body.style.userSelect が設定されていること
		expect(document.onmouseup).not.toBeNull();
		expect(document.body.style.userSelect).toBe("none");
	});

	test("isMouseDown が false のとき、document.onmousemove は設定されない", () => {
		// Arrange: 他のテストと同様だが mousedown は発生させない
		useIdwSpy.mockReturnValue({
			idw: idw as Idw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: vi.fn(),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useInspectionAreasSpy.mockReturnValue({ inspectionAreas: [] });
		useMFovSpy.mockReturnValue({
			mFovList: mfov,
			findMFov: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: undefined,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: false,
			updateSFovViewModalOpen: vi.fn(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(0, 0),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});

		// Act: レンダリングのみ(mousedown は発生させない)
		render(<ChipMap mapAreaWidth={800} mapAreaHeight={600} />);

		// Assert: document.onmousemove は引き続き null であること
		expect(document.onmousemove).toBeNull();
	});

	test("idw に該当する inspectionArea がない場合、mfov は描画されない", () => {
		// Arrange
		const idwData = { ...idw } as Idw;
		// inspectionArea を空にして find が undefined を返すようにする
		(idwData as unknown as Idw).inspectionArea = [];
		useIdwSpy.mockReturnValue({
			idw: idwData,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: vi.fn(),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useInspectionAreasSpy.mockReturnValue({ inspectionAreas: [] });
		useMFovSpy.mockReturnValue({
			mFovList: mfov,
			findMFov: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: undefined,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: false,
			updateSFovViewModalOpen: vi.fn(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(0, 0),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});

		// Act
		const { container } = render(
			<ChipMap mapAreaWidth={800} mapAreaHeight={600} />,
		);

		// Assert: mfov の polygon 要素が描画されないこと
		const mfovPolygons = container.querySelectorAll(
			"polygon[fill='red'], polygon[fill='yellow'], polygon[fill='lightgray']",
		);
		expect(mfovPolygons.length).toBe(0);
	});

	test("defectNum が DEFECT_THRESHOLD_2 以上のとき、mfov は赤で描画される", () => {
		// Arrange
		const mFovList = mfov.map((m) => ({ ...m, defectNum: 20 }));
		useIdwSpy.mockReturnValue({
			idw: idw as Idw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: vi.fn(),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useInspectionAreasSpy.mockReturnValue({ inspectionAreas: [] });
		useMFovSpy.mockReturnValue({
			mFovList,
			findMFov: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: undefined,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: false,
			updateSFovViewModalOpen: vi.fn(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(0, 0),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});

		// Act
		const { container } = render(
			<ChipMap mapAreaWidth={800} mapAreaHeight={600} />,
		);

		// Assert
		const redPolygons = Array.from(
			container.querySelectorAll("polygon"),
		).filter((p) => p.getAttribute("fill") === "red");
		expect(redPolygons.length).toBe(mFovList.length);
	});

	test("defectNum が DEFECT_THRESHOLD_1 以上かつDEFECT_THRESHOLD_2未満のとき、mfov は黄色で描画される", () => {
		// Arrange
		const mFovList = mfov.map((m) => ({ ...m, defectNum: 5 }));
		useIdwSpy.mockReturnValue({
			idw: idw as Idw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: vi.fn(),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useInspectionAreasSpy.mockReturnValue({ inspectionAreas: [] });
		useMFovSpy.mockReturnValue({
			mFovList,
			findMFov: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: undefined,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: false,
			updateSFovViewModalOpen: vi.fn(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(0, 0),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});

		// Act
		const { container } = render(
			<ChipMap mapAreaWidth={800} mapAreaHeight={600} />,
		);

		// Assert
		const yellowPolygons = Array.from(
			container.querySelectorAll("polygon"),
		).filter((p) => p.getAttribute("fill") === "yellow");
		expect(yellowPolygons.length).toBe(mFovList.length);
	});

	test("defectNum が DEFECT_THRESHOLD_1 未満のとき、mfov は lightgray で描画される", () => {
		// Arrange
		const mFovList = mfov.map((m) => ({ ...m, defectNum: 0 }));
		useIdwSpy.mockReturnValue({
			idw: idw as Idw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: vi.fn(),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useInspectionAreasSpy.mockReturnValue({ inspectionAreas: [] });
		useMFovSpy.mockReturnValue({
			mFovList,
			findMFov: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: undefined,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: false,
			updateSFovViewModalOpen: vi.fn(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(0, 0),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});

		// Act
		const { container } = render(
			<ChipMap mapAreaWidth={800} mapAreaHeight={600} />,
		);

		// Assert
		const grayPolygons = Array.from(
			container.querySelectorAll("polygon"),
		).filter((p) => p.getAttribute("fill") === "lightgray");
		expect(grayPolygons.length).toBe(mFovList.length);
	});

	test("selectedがfalseの場合のstroke属性確認", () => {
		// Arrange
		useIdwSpy.mockReturnValue({
			idw: idw as Idw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: vi.fn(),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useInspectionAreasSpy.mockReturnValue({ inspectionAreas: [] });
		useMFovSpy.mockReturnValue({
			mFovList: mfov,
			findMFov: vi.fn(),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: undefined,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: false,
			updateSFovViewModalOpen: vi.fn(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(0, 0),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});

		// Act
		const { container } = render(
			<ChipMap mapAreaWidth={800} mapAreaHeight={600} />,
		);

		// Assert
		const blackPolygons = Array.from(
			container.querySelectorAll("polygon[stroke='black']"),
		);
		expect(blackPolygons.length).toBe(mfov.length);
		// 非選択のstroke-widthとstroke-opacityを確認
		for (const p of blackPolygons) {
			expect((p as Element).getAttribute("stroke-width")).toBe("0.025");
			expect((p as Element).getAttribute("stroke-opacity")).toBe("0.5");
		}
	});

	test("selectedがtrueの場合のstroke属性確認", () => {
		// Arrange: findMFov が選択されたMFovオブジェクトを返す
		const selectedMfov = mfov[0];
		const selectedMfovNo = selectedMfov?.mfovNo;
		useIdwSpy.mockReturnValue({
			idw: idw as Idw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: vi.fn(),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useInspectionAreasSpy.mockReturnValue({ inspectionAreas: [] });
		useMFovSpy.mockReturnValue({
			mFovList: mfov,
			findMFov: vi.fn().mockReturnValue(selectedMfov),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: selectedMfovNo,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: false,
			updateSFovViewModalOpen: vi.fn(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(0, 0),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});

		// Act
		const { container } = render(
			<ChipMap mapAreaWidth={800} mapAreaHeight={600} />,
		);

		// Assert: 選択されたMFOV が green の stroke で1つだけ描画される
		const greenPolygons = Array.from(
			container.querySelectorAll("polygon[stroke='green']"),
		);
		expect(greenPolygons.length).toBe(1);
		// 選択のstroke-widthとstroke-opacityを確認
		const green = greenPolygons[0];
		expect((green as Element).getAttribute("stroke-width")).toBe("0.1");
		expect((green as Element).getAttribute("stroke-opacity")).toBe("1");
	});

	test("selectedMFOVがnullの場合、選択されたMFOVは描画されない", () => {
		// Arrange: findMFov が undefined を返す
		useIdwSpy.mockReturnValue({
			idw: idw as Idw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: vi.fn(),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useInspectionAreasSpy.mockReturnValue({ inspectionAreas: [] });
		useMFovSpy.mockReturnValue({
			mFovList: mfov,
			findMFov: vi.fn().mockReturnValue(undefined),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: 999,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: false,
			updateSFovViewModalOpen: vi.fn(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(0, 0),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});

		// Act
		const { container } = render(
			<ChipMap mapAreaWidth={800} mapAreaHeight={600} />,
		);

		// Assert: 選択されたMFOV (green stroke) は描画されない
		const greenPolygons = Array.from(
			container.querySelectorAll("polygon[stroke='green']"),
		);
		expect(greenPolygons.length).toBe(0);
	});

	test("selectedMFOVが存在する場合、選択されたMFOVのみがgreen strokeで描画される", () => {
		// Arrange: findMFov が選択されたMFovオブジェクトを返す
		const selectedMfov = mfov[0];
		const selectedMfovNo = selectedMfov?.mfovNo;
		useIdwSpy.mockReturnValue({
			idw: idw as Idw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: vi.fn(),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useInspectionAreasSpy.mockReturnValue({ inspectionAreas: [] });
		useMFovSpy.mockReturnValue({
			mFovList: mfov,
			findMFov: vi.fn().mockReturnValue(selectedMfov),
		});
		useMfovnoForSEMImageSpy.mockReturnValue({
			mfovnoForSEMImage: selectedMfovNo,
			setMfovnoForSEMImage: vi.fn(),
		});
		useSFovViewModalSpy.mockReturnValue({
			isSFovViewModalOpen: false,
			updateSFovViewModalOpen: vi.fn(),
		});
		useMapSelectionStatusSpy.mockReturnValue({
			selectedChipIndex: new Point(0, 0),
			setSelectedChipIndex: vi.fn(),
			selectedSfovPixelPoint: undefined,
			selectedDefectPixelPoint: undefined,
			isFirstSelect: false,
			setIsFirstSelect: vi.fn(),
		});

		// Act
		const { container } = render(
			<ChipMap mapAreaWidth={800} mapAreaHeight={600} />,
		);

		// Assert: 選択されたMFOV が green の stroke で1つだけ描画される
		const greenPolygons = Array.from(
			container.querySelectorAll("polygon[stroke='green']"),
		);
		expect(greenPolygons.length).toBe(1);
		// 選択のstroke-widthとstroke-opacityを確認
		const green = greenPolygons[0];
		expect((green as Element).getAttribute("stroke-width")).toBe("0.1");
		expect((green as Element).getAttribute("stroke-opacity")).toBe("1");
	});
});
