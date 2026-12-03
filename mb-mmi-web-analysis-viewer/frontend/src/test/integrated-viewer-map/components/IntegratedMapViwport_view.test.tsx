import { cleanup, render, waitFor } from "@testing-library/react";
import { Point } from "pixi.js";
import { afterEach, describe, expect, test, vi } from "vitest";
import { IS_CHIP_EXIST } from "~/config";
import { DEFECT_GRAPHICS_NAME } from "~/features/integrated-viewer-map/components/Defect";
import { MFOV_HEX_GRAPHICS_NAME } from "~/features/integrated-viewer-map/components/DrawMFovHex";
import { SFOV_THUMBNAIL_SPRITE_NAME } from "~/features/integrated-viewer-map/components/SFovThumbnail";
import { IntegratedMapViewport } from "~/features/integrated-viewer-map/components/IntegratedMapViewport";
import * as useChipMapInfo from "~/features/integrated-viewer-map/hooks/useChipMapInfo";
import * as useMapInfo from "~/features/integrated-viewer-map/hooks/useMapInfo";
import * as useIdw from "~/features/map/hooks/useIdw";
import * as useMapClickedStatus from "~/features/misc/hooks/useMapClickedStatus";
import * as useMapSelectionStatus from "~/features/misc/hooks/useMapSelectionStatus";
import * as useRectSelecting from "~/features/training-mode/hooks/useRectSelecting";
import * as useViewport from "~/features/training-mode/hooks/useViewport";

// ----- @pixi/react と pixi-viewport のモック
let mockViewportInstance: {
	resize: ReturnType<typeof vi.fn>;
	drag: ReturnType<typeof vi.fn>;
	pinch: ReturnType<typeof vi.fn>;
	wheel: ReturnType<typeof vi.fn>;
	clampZoom: ReturnType<typeof vi.fn>;
	setZoom: ReturnType<typeof vi.fn>;
	moveCenter: ReturnType<typeof vi.fn>;
	on: ReturnType<typeof vi.fn>;
	once: ReturnType<typeof vi.fn>;
	pause: boolean;
	scale: { x: number };
	center: Point;
	toWorld: ReturnType<typeof vi.fn>;
	left: number;
	right: number;
	top: number;
	bottom: number;
};

vi.mock("pixi-viewport", () => {
	return {
		Viewport: vi.fn().mockImplementation(() => {
			mockViewportInstance = {
				resize: vi.fn(),
				drag: vi.fn().mockReturnThis(),
				pinch: vi.fn().mockReturnThis(),
				wheel: vi.fn().mockReturnThis(),
				clampZoom: vi.fn().mockReturnThis(),
				setZoom: vi.fn().mockReturnThis(),
				moveCenter: vi.fn().mockReturnThis(),
				on: vi.fn().mockReturnThis(),
				once: vi.fn().mockReturnThis(),
				pause: false,
				scale: { x: 1 },
				center: new Point(0, 0),
				toWorld: vi.fn((point: Point) => point),
				left: 0,
				right: 100,
				top: 0,
				bottom: 100,
			};
			return mockViewportInstance;
		}),
	};
});

let shouldAssignRef = true;

vi.mock("@pixi/react", async () => {
	const actual = await vi.importActual("@pixi/react");
	const ReactModule = await vi.importActual<typeof import("react")>("react");
	return {
		...actual,
		useApp: () => ({
			ticker: { add: vi.fn(), remove: vi.fn() },
			renderer: {
				events: {
					domElement: document.createElement("canvas"),
				},
			},
		}),
		PixiComponent: vi.fn(
			(
				_name: string,
				config: {
					create: (
						props: Record<string, unknown>,
					) => typeof mockViewportInstance;
					applyProps?: (
						instance: typeof mockViewportInstance,
						oldProps: Record<string, unknown>,
						newProps: Record<string, unknown>,
					) => void;
				},
			) => {
				// forwardRef で親コンポーネントからの ref を受け取り設定する
				return ReactModule.forwardRef<unknown, Record<string, unknown>>(
					(props, ref) => {
						const viewport = config.create(props);
						if (ref && shouldAssignRef) {
							if (typeof ref === "function") {
								ref(viewport as never);
							} else {
								(ref as { current: unknown }).current = viewport;
							}
						}
						return null;
					},
				);
			},
		),
	};
});

// ----- モック準備
const useMapInfoSpy = vi.spyOn(useMapInfo, "useMapInfo");
const setScale = vi.fn();
const setMapDisplayPoint = vi.fn();
const mapInfo = {
	scale: 100,
	setScale,
	displayViewArea: {
		leftTopPoint: new Point(0, 0),
		rightBottomPoint: new Point(1, 1),
	},
	setMapDisplayPoint,
	mFovDrawInfoForSFovMap: new Map(),
	updateDrawMFovPointInfos: vi.fn(),
};
useMapInfoSpy.mockReturnValue(mapInfo);

const useMapDisplaySpy = vi.spyOn(useMapInfo, "useMapDisplay");
const moveSelectedObjPoint = vi.fn();
const mapDisplay = {
	displayCenterPoint: new Point(),
	enableMoveSelectedObjPoint: true,
	moveSelectedObjPoint,
	setDisplayCenterPoint: vi.fn(),
};

const useMapClickedStatusSpy = vi.spyOn(
	useMapClickedStatus,
	"useMapClickedStatus",
);
const setClickedPoint = vi.fn();
useMapClickedStatusSpy.mockReturnValue({
	clickedPoint: undefined,
	clickedButton: undefined,
	clickedTargetName: undefined,
	clientPosition: undefined,
	clickEvent: undefined,
	setClickedPoint,
});

const useMapSelectionStatusSpy = vi.spyOn(
	useMapSelectionStatus,
	"useMapSelectionStatus",
);
const mapSelectionStatus = {
	selectedChipIndex: new Point(),
	setSelectedChipIndex: vi.fn(),
	selectedSfovPixelPoint: new Point(),
	selectedDefectPixelPoint: new Point(),
	isFirstSelect: false,
	setIsFirstSelect: vi.fn(),
};

const useRectSelectingSpy = vi.spyOn(useRectSelecting, "useRectSelecting");
const rectSelecting = {
	isRectSelecting: false,
	onMouseMoveCapture: vi.fn(),
	onMouseUpCapture: vi.fn(),
	rectSelectingPointStart: undefined,
	rectSelectingPointEnd: undefined,
};

const useViewportSpy = vi.spyOn(useViewport, "useViewport");
useViewportSpy.mockReturnValue({
	viewport: undefined,
	toWorld: vi.fn(),
	setViewport: vi.fn(),
});
// --------------------------------

describe("IntegratedMapViewport Render確認", () => {
	afterEach(() => {
		vi.clearAllMocks();

		useMapDisplaySpy.mockReset();
		useMapSelectionStatusSpy.mockReset();
		useRectSelectingSpy.mockReset();
		shouldAssignRef = true;

		cleanup();
	});

	test("minScale/maxScale指定省略時 ViewPort.clampZoomが固定値で呼ばれる", () => {
		// Arrange: モックを設定
		useMapDisplaySpy.mockReturnValue(mapDisplay);
		useMapSelectionStatusSpy.mockReturnValue(mapSelectionStatus);
		useRectSelectingSpy.mockReturnValue(rectSelecting);

		// Act: コンポーネントをレンダリング
		const { container } = render(
			<IntegratedMapViewport width={100} height={100} />,
		);

		// Assert: clampZoomが固定値で呼ばれることを確認
		expect(container).toBeTruthy();
		expect(mockViewportInstance).toBeDefined();
		expect(mockViewportInstance.drag).toHaveBeenCalled();
		expect(mockViewportInstance.pinch).toHaveBeenCalled();
		expect(mockViewportInstance.wheel).toHaveBeenCalled();
		expect(mockViewportInstance.clampZoom).toHaveBeenCalledWith({
			minScale: useMapInfo.MAP_MIN_SCALE,
			maxScale: useMapInfo.MAP_MAX_SCALE,
		});
	});

	test("minScale/maxScale指定時 ViewPort.clampZoomが指定値で呼ばれる", () => {
		// Arrange
		useMapDisplaySpy.mockReturnValue(mapDisplay);
		useMapSelectionStatusSpy.mockReturnValue(mapSelectionStatus);
		useRectSelectingSpy.mockReturnValue(rectSelecting);

		// Act: minScale/maxScale を指定してレンダリング
		render(
			<IntegratedMapViewport
				width={200}
				height={150}
				minScale={0.5}
				maxScale={5}
			/>,
		);

		// Assert: clampZoomが指定した値で呼ばれることを確認
		expect(mockViewportInstance.clampZoom).toHaveBeenCalledWith({
			minScale: 0.5,
			maxScale: 5,
		});
	});

	test("isRectSelecting=true時 viewport.pauseがtrueになる", async () => {
		// Arrange: isRectSelecting を true に設定
		useMapDisplaySpy.mockReturnValue(mapDisplay);
		useMapSelectionStatusSpy.mockReturnValue(mapSelectionStatus);
		useRectSelectingSpy.mockReturnValue({
			...rectSelecting,
			isRectSelecting: true,
		});

		// Act: レンダリング
		render(<IntegratedMapViewport width={100} height={100} />);

		// Assert: useEffect 反映後に pause が true になること
		await waitFor(() => expect(mockViewportInstance.pause).toBe(true));
	});

	test("isRectSelecting=false時 viewport.pauseがfalseになる", () => {
		// Arrange: isRectSelecting を false に設定
		useMapDisplaySpy.mockReturnValue(mapDisplay);
		useMapSelectionStatusSpy.mockReturnValue(mapSelectionStatus);
		useRectSelectingSpy.mockReturnValue({
			...rectSelecting,
			isRectSelecting: false,
		});

		// Act: レンダリング
		render(<IntegratedMapViewport width={100} height={100} />);

		// Assert: viewport.pause が false に設定されることを確認
		expect(mockViewportInstance.pause).toBe(false);
	});

	test("初回レンダリング時のみ moveSelectedObjPointが呼ばれる", () => {
		// Arrange: 初回選択状態を設定（初回で呼ばれた後に isInitSelectRef.current が true になる）
		useMapDisplaySpy.mockReturnValue(mapDisplay);
		useMapSelectionStatusSpy.mockReturnValue({
			...mapSelectionStatus,
			isFirstSelect: true,
			selectedSfovPixelPoint: new Point(50, 50),
		});
		useRectSelectingSpy.mockReturnValue(rectSelecting);

		// Act: 初回レンダリングで 1 回呼ばれる
		const { rerender } = render(
			<IntegratedMapViewport width={100} height={100} />,
		);
		expect(moveSelectedObjPoint).toHaveBeenCalledTimes(1);

		// Act: 同条件で再レンダリング（isInitSelectRef.current が true のため早期 return）
		rerender(<IntegratedMapViewport width={100} height={100} />);

		// Assert: 呼び出し回数が増えないことを検証
		expect(moveSelectedObjPoint).toHaveBeenCalledTimes(1);
	});

	test("selectedSfovPixelPointがnull時 moveSelectedObjPointは呼ばれない", () => {
		// Arrange: selectedSfovPixelPoint を undefined に設定
		useMapDisplaySpy.mockReturnValue(mapDisplay);
		useMapSelectionStatusSpy.mockReturnValue({
			...mapSelectionStatus,
			isFirstSelect: true,
			selectedSfovPixelPoint: undefined,
		});
		useRectSelectingSpy.mockReturnValue(rectSelecting);

		// Act: レンダリング
		render(<IntegratedMapViewport width={100} height={100} />);

		// Assert: moveSelectedObjPoint が呼ばれないことを確認
		expect(moveSelectedObjPoint).not.toHaveBeenCalled();
	});

	test("viewportRefがnull時 moveSelectedObjPointは呼ばれない", async () => {
		// Arrange: 初回選択状態だが、viewportRef は null
		useMapDisplaySpy.mockReturnValue(mapDisplay);
		useMapSelectionStatusSpy.mockReturnValue({
			...mapSelectionStatus,
			isFirstSelect: true,
			selectedSfovPixelPoint: new Point(50, 50),
		});
		useRectSelectingSpy.mockReturnValue(rectSelecting);

		// ref を設定しないようにフラグをオフにする
		shouldAssignRef = false;

		// Act: レンダリング
		render(<IntegratedMapViewport width={100} height={100} />);

		// Assert: viewportRef.current が null のため、moveSelectedObjPoint は呼ばれない
		expect(moveSelectedObjPoint).not.toHaveBeenCalled();
	});

	test("isFirstSelect=false時 moveSelectedObjPointは呼ばれない", () => {
		// Arrange: isFirstSelect を false に設定
		useMapDisplaySpy.mockReturnValue(mapDisplay);
		useMapSelectionStatusSpy.mockReturnValue({
			...mapSelectionStatus,
			isFirstSelect: false,
			selectedSfovPixelPoint: new Point(50, 50),
		});
		useRectSelectingSpy.mockReturnValue(rectSelecting);

		// Act: レンダリング
		render(<IntegratedMapViewport width={100} height={100} />);

		// Assert: moveSelectedObjPoint が呼ばれないことを確認
		expect(moveSelectedObjPoint).not.toHaveBeenCalled();
	});

	test("viewportRefがnull時 moveCenterは呼ばれない", async () => {
		// Arrange: displayCenterPoint を非ゼロに設定し、ref を設定しない
		const centerPoint = new Point(10, 20);
		useMapDisplaySpy.mockReturnValue({
			...mapDisplay,
			displayCenterPoint: centerPoint,
		});
		useMapSelectionStatusSpy.mockReturnValue(mapSelectionStatus);
		useRectSelectingSpy.mockReturnValue(rectSelecting);
		// ref を設定しない
		shouldAssignRef = false;

		// Act: レンダリング
		render(<IntegratedMapViewport width={100} height={100} />);

		// Assert: displayCenterPoint による moveCenter 呼び出しは発生しない
		const moveCenterCalls = mockViewportInstance.moveCenter.mock.calls;
		const hasCenterPointCall = moveCenterCalls.some(
			(call) => call[0] === centerPoint.x && call[1] === centerPoint.y,
		);
		expect(hasCenterPointCall).toBe(false);
	});

	test("displayCenterPoint.x=0時 moveCenterは呼ばれない", () => {
		// Arrange: displayCenterPoint.x を 0、y を非ゼロに設定
		useMapDisplaySpy.mockReturnValue({
			...mapDisplay,
			displayCenterPoint: new Point(0, 25),
		});
		useMapSelectionStatusSpy.mockReturnValue(mapSelectionStatus);
		useRectSelectingSpy.mockReturnValue(rectSelecting);

		// Act: レンダリング
		render(<IntegratedMapViewport width={100} height={100} />);

		// Assert: moveCenter が displayCenterPoint の x=0 によって呼ばれないことを確認
		const moveCenterCalls = mockViewportInstance.moveCenter.mock.calls;
		const hasCenterPointCall = moveCenterCalls.some(
			(call) => call[0] === 0 && call[1] === 25,
		);
		expect(hasCenterPointCall).toBe(false);
	});

	test("displayCenterPoint.y=0時 moveCenterは呼ばれない", () => {
		// Arrange: displayCenterPoint.y を 0、x を非ゼロに設定
		useMapDisplaySpy.mockReturnValue({
			...mapDisplay,
			displayCenterPoint: new Point(30, 0),
		});
		useMapSelectionStatusSpy.mockReturnValue(mapSelectionStatus);
		useRectSelectingSpy.mockReturnValue(rectSelecting);

		// Act: レンダリング
		render(<IntegratedMapViewport width={100} height={100} />);

		// Assert: moveCenter が displayCenterPoint の y=0 によって呼ばれないことを確認
		const moveCenterCalls = mockViewportInstance.moveCenter.mock.calls;
		const hasCenterPointCall = moveCenterCalls.some(
			(call) => call[0] === 30 && call[1] === 0,
		);
		expect(hasCenterPointCall).toBe(false);
	});

	test("displayCenterPointが0以外時 moveCenterが呼ばれる", () => {
		// Arrange: displayCenterPoint を非ゼロ値に設定
		const centerPoint = new Point(50, 75);
		useMapDisplaySpy.mockReturnValue({
			...mapDisplay,
			displayCenterPoint: centerPoint,
		});
		useMapSelectionStatusSpy.mockReturnValue(mapSelectionStatus);
		useRectSelectingSpy.mockReturnValue(rectSelecting);

		// Act: レンダリング
		render(<IntegratedMapViewport width={100} height={100} />);

		// Assert: moveCenter が displayCenterPoint の座標で呼ばれることを確認
		expect(mockViewportInstance.moveCenter).toHaveBeenCalledWith(
			centerPoint.x,
			centerPoint.y,
		);
	});

	test("viewportRefがnull時 pauseは変更されない", async () => {
		// Arrange: isRectSelecting を true、ref を設定しない
		useMapDisplaySpy.mockReturnValue(mapDisplay);
		useMapSelectionStatusSpy.mockReturnValue(mapSelectionStatus);
		useRectSelectingSpy.mockReturnValue({
			...rectSelecting,
			isRectSelecting: true,
		});
		// ref を設定しないようにフラグをオフにする
		shouldAssignRef = false;

		// Act: レンダリング
		render(<IntegratedMapViewport width={100} height={100} />);

		// Assert: viewportRef.current が null のため pause は初期値のまま（false）
		expect(mockViewportInstance.pause).toBe(false);
	});

	test("viewportRefがnull時(scale変更) setZoomは呼ばれない", async () => {
		// Arrange: scale を変更し、ref を設定しない
		const customScale = 3.2;
		useMapDisplaySpy.mockReturnValue(mapDisplay);
		useMapSelectionStatusSpy.mockReturnValue(mapSelectionStatus);
		useRectSelectingSpy.mockReturnValue(rectSelecting);
		useMapInfoSpy.mockReturnValue({
			...mapInfo,
			scale: customScale,
		});
		// ref を設定しない
		shouldAssignRef = false;

		// Act: レンダリング
		render(<IntegratedMapViewport width={100} height={100} />);

		// Assert: customScale による setZoom 呼び出しは発生しない
		const setZoomCalls = mockViewportInstance.setZoom.mock.calls;
		const hasCustomScaleCall = setZoomCalls.some(
			(call) => call[0] === customScale && call[1] === true,
		);
		expect(hasCustomScaleCall).toBe(false);
	});

	test("scale変更時 setZoomが呼ばれる", () => {
		// Arrange: scale を設定
		const customScale = 2.5;
		useMapDisplaySpy.mockReturnValue(mapDisplay);
		useMapSelectionStatusSpy.mockReturnValue(mapSelectionStatus);
		useRectSelectingSpy.mockReturnValue(rectSelecting);
		useMapInfoSpy.mockReturnValue({
			...mapInfo,
			scale: customScale,
		});

		// Act: レンダリング
		render(<IntegratedMapViewport width={100} height={100} />);

		// Assert: setZoom が scale の値で呼ばれることを確認
		expect(mockViewportInstance.setZoom).toHaveBeenCalledWith(
			customScale,
			true,
		);
	});

	test("mFOV・Defect・sFOVクリックはChip選択を変えず、背景クリックはChipを選択する", () => {
		useMapDisplaySpy.mockReturnValue(mapDisplay);
		useMapSelectionStatusSpy.mockReturnValue(mapSelectionStatus);
		useRectSelectingSpy.mockReturnValue(rectSelecting);
		render(<IntegratedMapViewport width={100} height={100} />);

		const clickedHandler = mockViewportInstance.on.mock.calls.find(
			([eventName]) => eventName === "clicked",
		)?.[1] as
			| ((event: {
					event: {
						target?: { name?: string };
						button?: number;
						nativeEvent?: PointerEvent;
					};
					world: Point;
				}) => void)
			| undefined;
		const worldPoint = new Point(20, 30);
		clickedHandler?.({
			event: { button: 0, target: { name: MFOV_HEX_GRAPHICS_NAME } },
			world: worldPoint,
		});
		expect(setClickedPoint).not.toHaveBeenCalled();

		clickedHandler?.({
			event: { button: 0, target: { name: DEFECT_GRAPHICS_NAME } },
			world: worldPoint,
		});
		clickedHandler?.({
			event: { button: 0, target: { name: DEFECT_GRAPHICS_NAME } },
			world: worldPoint,
		});
		expect(setClickedPoint).not.toHaveBeenCalled();
		clickedHandler?.({
			event: { button: 0, target: { name: SFOV_THUMBNAIL_SPRITE_NAME } },
			world: worldPoint,
		});
		expect(setClickedPoint).not.toHaveBeenCalled();

		clickedHandler?.({
			event: {
				button: 0,
				target: { name: "" },
				nativeEvent: { clientX: 120, clientY: 240 } as PointerEvent,
			},
			world: worldPoint,
		});
		expect(setClickedPoint).toHaveBeenCalledWith(worldPoint, 0, "", {
			x: 120,
			y: 240,
		});
		clickedHandler?.({
			event: { button: 2, target: { name: "" } },
			world: worldPoint,
		});
		expect(setClickedPoint).toHaveBeenLastCalledWith(
			worldPoint,
			2,
			"",
			undefined,
		);
	});

	test("背景pointermoveだけChip hover regionとclient位置を通知する", () => {
		const useIdwSpy = vi.spyOn(useIdw, "useIdw").mockReturnValue({
			idw: {} as never,
			calcDrawChipIndex: vi.fn(() => new Point(1, 2)),
			toIdwChipIndex: vi.fn(() => new Point(-2, 3)),
			toDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		const useChipMapInfoSpy = vi
			.spyOn(useChipMapInfo, "useChipMapInfo")
			.mockReturnValue({
				chipMapInfo: {
					pixelSizeX: 100,
					pixelSizeY: 100,
					chipArrayCountX: 2,
					chipArrayCountY: 3,
					chipExist: ["XX", "XX", `X${IS_CHIP_EXIST}`],
					scaleX: 1,
					scaleY: 1,
				},
			});
		useMapDisplaySpy.mockReturnValue(mapDisplay);
		useMapSelectionStatusSpy.mockReturnValue(mapSelectionStatus);
		useRectSelectingSpy.mockReturnValue(rectSelecting);
		const onChipHover = vi.fn();
		render(
			<IntegratedMapViewport
				width={100}
				height={100}
				onChipHover={onChipHover}
			/>,
		);
		const pointerMove = mockViewportInstance.on.mock.calls.find(
			([eventName]) => eventName === "pointermove",
		)?.[1] as
			| ((event: {
					global: Point;
					target: { name?: string };
					nativeEvent: { clientX: number; clientY: number };
				}) => void)
			| undefined;
		const event = {
			global: new Point(50, 60),
			nativeEvent: { clientX: 200, clientY: 300 },
		};

		pointerMove?.({ ...event, target: { name: MFOV_HEX_GRAPHICS_NAME } });
		expect(onChipHover).not.toHaveBeenCalled();
		pointerMove?.({ ...event, target: { name: DEFECT_GRAPHICS_NAME } });
		expect(onChipHover).toHaveBeenCalledWith(null);
		pointerMove?.({ ...event, target: { name: "" } });
		expect(onChipHover).toHaveBeenCalledWith(
			{ chipX: -2, chipY: 3 },
			{ x: 200, y: 300 },
		);
		useIdwSpy.mockRestore();
		useChipMapInfoSpy.mockRestore();
	});
});
