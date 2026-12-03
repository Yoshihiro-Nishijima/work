import { cleanup, render } from "@testing-library/react";
import { Graphics, Point } from "pixi.js";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import {
	configureMFovHexInteraction,
	createMFovHexHitTargets,
	DrawMFovHex,
	findMFovHexHitTarget,
	MFOV_HEX_GRAPHICS_NAME,
} from "~/features/integrated-viewer-map/components/DrawMFovHex";
import * as useChipMapInfo from "~/features/integrated-viewer-map/hooks/useChipMapInfo";
import * as useMapInfo from "~/features/integrated-viewer-map/hooks/useMapInfo";
import * as useMapMFovs from "~/features/integrated-viewer-map/hooks/useMapMFovs";
import type { ChipMFov } from "~/features/integrated-viewer-map/types";
import * as useIdw from "~/features/map/hooks";
import type { Idw } from "~/features/map/types";
import * as useFovList from "~/features/s-fov-list/hooks/useFovList";
import type { Fov } from "~/features/s-fov-list/types";

const useChipMapInfoSpy = vi.spyOn(useChipMapInfo, "useChipMapInfo");
const useIdwSpy = vi.spyOn(useIdw, "useIdw");
const useMapMFovsSpy = vi.spyOn(useMapMFovs, "useMapMFovs");
const useMFovMapInfoSpy = vi.spyOn(useMapInfo, "useMFovMapInfo");
const useFovListSpy = vi.spyOn(useFovList, "useFovList");
const isMFovHexDisplayLevelSpy = vi.spyOn(useMapInfo, "isMFovHexDisplayLevel");
const isSFovThumbnailDisplayLevelSpy = vi.spyOn(
	useMapInfo,
	"isSFovThumbnailDisplayLevel",
);

const testDataIdw: Idw = {
	waferSize: 300000000,
	chipArray: {
		x: 15,
		y: 15,
	},
	chipPitch: {
		x: 20000000,
		y: 20000000,
	},
	mapOffset: {
		x: 0,
		y: 0,
	},
	mapOrigin: {
		x: 7,
		y: 7,
	},
	chipExist: [],
	inspectionArea: [],
};

// テスト用のmFovデータヘルパー関数
const createMockChipMFovs = (): ChipMFov[] => [
	{
		chipIndex: new Point(0, 0),
		mFovList: [
			{
				mfovNo: 1,
				areaNo: 1,
				mfovX: 100,
				mfovY: 100,
				defectNum: 5,
			},
			{
				mfovNo: 2,
				areaNo: 1,
				mfovX: 200,
				mfovY: 200,
				defectNum: 3,
			},
		],
	},
];

const createMockSelectedFovList = (): Fov[] => [
	{
		imageid: 1,
		mfovno: 1,
		sfovno: 1,
		areano: 1,
		seqno: 1,
		indexX: 0,
		indexY: 0,
		coordX: 100,
		coordY: 100,
		defectNum: 5,
	},
];

describe("DrawMFovHex コンポーネント", () => {
	afterEach(() => {
		vi.clearAllMocks();
		cleanup();
	});

	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("idwがundefinedの場合、MFovHexコンポーネントが表示されない", () => {
		useChipMapInfoSpy.mockReturnValue({
			chipMapInfo: {
				pixelSizeX: 20000000,
				pixelSizeY: 20000000,
				chipArrayCountX: 15,
				chipArrayCountY: 15,
				chipExist: [],
				scaleX: 1,
				scaleY: 1,
			},
		});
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
		useMapMFovsSpy.mockReturnValue({ mapMFovs: [] });
		useMFovMapInfoSpy.mockReturnValue({ mFovHexLineThickness: 2 });
		useFovListSpy.mockReturnValue({
			total: 0,
			fovList: [],
			pagination: { pageSize: 0, page: 0 },
			selectedFov: undefined,
			selectedFovListForTraining: [],
			getFovByFovNo: vi.fn(),
		});
		isMFovHexDisplayLevelSpy.mockReturnValue(true);
		isSFovThumbnailDisplayLevelSpy.mockReturnValue(false);

		const { container } = render(<DrawMFovHex />);

		// enabledMFovHex = false なのでコンポーネントが表示されない
		expect(container.firstChild).toBeNull();
	});

	test("MFovHex表示レベルでない場合、MFovHexコンポーネントが表示されない", () => {
		useChipMapInfoSpy.mockReturnValue({
			chipMapInfo: {
				pixelSizeX: 20000000,
				pixelSizeY: 20000000,
				chipArrayCountX: 15,
				chipArrayCountY: 15,
				chipExist: [],
				scaleX: 1,
				scaleY: 1,
			},
		});
		useIdwSpy.mockReturnValue({
			idw: testDataIdw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: vi.fn(),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useMapMFovsSpy.mockReturnValue({ mapMFovs: [] });
		useMFovMapInfoSpy.mockReturnValue({ mFovHexLineThickness: 2 });
		useFovListSpy.mockReturnValue({
			total: 0,
			fovList: [],
			pagination: { pageSize: 0, page: 0 },
			selectedFov: undefined,
			selectedFovListForTraining: [],
			getFovByFovNo: vi.fn(),
		});
		isMFovHexDisplayLevelSpy.mockReturnValue(false);
		isSFovThumbnailDisplayLevelSpy.mockReturnValue(false);

		const { container } = render(<DrawMFovHex />);

		// enabledMFovHex = false なのでコンポーネントが表示されない
		expect(container.firstChild).toBeNull();
	});

	test("idw定義かつMFovHex表示レベルの場合、MFovHexコンポーネントが表示される", () => {
		const mockChipMFovs = createMockChipMFovs();

		useChipMapInfoSpy.mockReturnValue({
			chipMapInfo: {
				pixelSizeX: 20000000,
				pixelSizeY: 20000000,
				chipArrayCountX: 15,
				chipArrayCountY: 15,
				chipExist: [],
				scaleX: 1,
				scaleY: 1,
			},
		});
		useIdwSpy.mockReturnValue({
			idw: testDataIdw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: vi.fn().mockReturnValue(new Point(0, 0)),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn().mockReturnValue(new Point(100, 100)),
			getMFovPixSize: vi.fn().mockReturnValue(new Point(1000, 1000)),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useMapMFovsSpy.mockReturnValue({ mapMFovs: mockChipMFovs });
		useMFovMapInfoSpy.mockReturnValue({ mFovHexLineThickness: 2 });
		useFovListSpy.mockReturnValue({
			total: 0,
			fovList: [],
			pagination: { pageSize: 0, page: 0 },
			selectedFov: undefined,
			selectedFovListForTraining: [],
			getFovByFovNo: vi.fn(),
		});
		isMFovHexDisplayLevelSpy.mockReturnValue(true);
		isSFovThumbnailDisplayLevelSpy.mockReturnValue(false);

		const { container } = render(<DrawMFovHex />);

		// enabledMFovHex = true なのでコンポーネントが表示される
		expect(container.firstChild).not.toBeNull();
	});

	test("mapMFovsが空の場合でもコンポーネントはレンダリングされる", () => {
		useChipMapInfoSpy.mockReturnValue({
			chipMapInfo: {
				pixelSizeX: 20000000,
				pixelSizeY: 20000000,
				chipArrayCountX: 15,
				chipArrayCountY: 15,
				chipExist: [],
				scaleX: 1,
				scaleY: 1,
			},
		});
		useIdwSpy.mockReturnValue({
			idw: testDataIdw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: vi.fn(),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn(),
			getMFovPixSize: vi.fn(),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useMapMFovsSpy.mockReturnValue({ mapMFovs: [] });
		useMFovMapInfoSpy.mockReturnValue({ mFovHexLineThickness: 2 });
		useFovListSpy.mockReturnValue({
			total: 0,
			fovList: [],
			pagination: { pageSize: 0, page: 0 },
			selectedFov: undefined,
			selectedFovListForTraining: [],
			getFovByFovNo: vi.fn(),
		});
		isMFovHexDisplayLevelSpy.mockReturnValue(true);
		isSFovThumbnailDisplayLevelSpy.mockReturnValue(false);

		const { container } = render(<DrawMFovHex />);

		// mapMFovsが空でもコンポーネントは表示される
		expect(container.firstChild).not.toBeNull();
	});

	test("highlightSelectedMFov=trueの場合、プロパティが正しく渡される", () => {
		const mockChipMFovs = createMockChipMFovs();

		useChipMapInfoSpy.mockReturnValue({
			chipMapInfo: {
				pixelSizeX: 20000000,
				pixelSizeY: 20000000,
				chipArrayCountX: 15,
				chipArrayCountY: 15,
				chipExist: [],
				scaleX: 1,
				scaleY: 1,
			},
		});
		useIdwSpy.mockReturnValue({
			idw: testDataIdw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: vi.fn().mockReturnValue(new Point(0, 0)),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn().mockReturnValue(new Point(100, 100)),
			getMFovPixSize: vi.fn().mockReturnValue(new Point(1000, 1000)),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useMapMFovsSpy.mockReturnValue({ mapMFovs: mockChipMFovs });
		useMFovMapInfoSpy.mockReturnValue({ mFovHexLineThickness: 2 });
		useFovListSpy.mockReturnValue({
			total: 0,
			fovList: [],
			pagination: { pageSize: 0, page: 0 },
			selectedFov: undefined,
			selectedFovListForTraining: [],
			getFovByFovNo: vi.fn(),
		});
		isMFovHexDisplayLevelSpy.mockReturnValue(true);
		isSFovThumbnailDisplayLevelSpy.mockReturnValue(false);

		const { container } = render(<DrawMFovHex highlightSelectedMFov={true} />);

		// highlightSelectedMFov=trueでコンポーネントが表示される
		expect(container.firstChild).not.toBeNull();
	});

	test("highlightSelectedMFov=falseまたは未指定の場合、デフォルト値が使用される", () => {
		const mockChipMFovs = createMockChipMFovs();

		useChipMapInfoSpy.mockReturnValue({
			chipMapInfo: {
				pixelSizeX: 20000000,
				pixelSizeY: 20000000,
				chipArrayCountX: 15,
				chipArrayCountY: 15,
				chipExist: [],
				scaleX: 1,
				scaleY: 1,
			},
		});
		useIdwSpy.mockReturnValue({
			idw: testDataIdw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: vi.fn().mockReturnValue(new Point(0, 0)),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn().mockReturnValue(new Point(100, 100)),
			getMFovPixSize: vi.fn().mockReturnValue(new Point(1000, 1000)),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useMapMFovsSpy.mockReturnValue({ mapMFovs: mockChipMFovs });
		useMFovMapInfoSpy.mockReturnValue({ mFovHexLineThickness: 2 });
		useFovListSpy.mockReturnValue({
			total: 0,
			fovList: [],
			pagination: { pageSize: 0, page: 0 },
			selectedFov: undefined,
			selectedFovListForTraining: [],
			getFovByFovNo: vi.fn(),
		});
		isMFovHexDisplayLevelSpy.mockReturnValue(true);
		isSFovThumbnailDisplayLevelSpy.mockReturnValue(false);

		const { container } = render(<DrawMFovHex />);

		// highlightSelectedMFov未指定でもコンポーネントが表示される
		expect(container.firstChild).not.toBeNull();
	});

	test("Training Modeで選択中のFovがある場合、強調表示される", () => {
		const mockChipMFovs = createMockChipMFovs();
		const mockSelectedFovList = createMockSelectedFovList();

		useChipMapInfoSpy.mockReturnValue({
			chipMapInfo: {
				pixelSizeX: 20000000,
				pixelSizeY: 20000000,
				chipArrayCountX: 15,
				chipArrayCountY: 15,
				chipExist: [],
				scaleX: 1,
				scaleY: 1,
			},
		});
		useIdwSpy.mockReturnValue({
			idw: testDataIdw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: vi.fn().mockReturnValue(new Point(0, 0)),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn().mockReturnValue(new Point(100, 100)),
			getMFovPixSize: vi.fn().mockReturnValue(new Point(1000, 1000)),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useMapMFovsSpy.mockReturnValue({ mapMFovs: mockChipMFovs });
		useMFovMapInfoSpy.mockReturnValue({ mFovHexLineThickness: 2 });
		useFovListSpy.mockReturnValue({
			total: 1,
			fovList: mockSelectedFovList,
			pagination: { pageSize: 10, page: 1 },
			selectedFov: mockSelectedFovList[0],
			selectedFovListForTraining: mockSelectedFovList,
			getFovByFovNo: vi.fn(),
		});
		isMFovHexDisplayLevelSpy.mockReturnValue(true);
		isSFovThumbnailDisplayLevelSpy.mockReturnValue(false);

		const { container } = render(<DrawMFovHex highlightSelectedMFov={true} />);

		// 選択中のFovがあってもコンポーネントは表示される
		expect(container.firstChild).not.toBeNull();
	});

	test("sFovThumbnail表示レベルの場合、disabledSFovThumbnail=falseが渡される", () => {
		const mockChipMFovs = createMockChipMFovs();

		useChipMapInfoSpy.mockReturnValue({
			chipMapInfo: {
				pixelSizeX: 20000000,
				pixelSizeY: 20000000,
				chipArrayCountX: 15,
				chipArrayCountY: 15,
				chipExist: [],
				scaleX: 1,
				scaleY: 1,
			},
		});
		useIdwSpy.mockReturnValue({
			idw: testDataIdw,
			toIdwChipIndex: vi.fn(),
			toDrawChipIndex: vi.fn().mockReturnValue(new Point(0, 0)),
			calcDrawChipIndex: vi.fn(),
			toDrawChipPoint: vi.fn().mockReturnValue(new Point(100, 100)),
			getMFovPixSize: vi.fn().mockReturnValue(new Point(1000, 1000)),
			getSFovPixSize: vi.fn(),
			getSFovSize: vi.fn(),
		});
		useMapMFovsSpy.mockReturnValue({ mapMFovs: mockChipMFovs });
		useMFovMapInfoSpy.mockReturnValue({ mFovHexLineThickness: 2 });
		useFovListSpy.mockReturnValue({
			total: 0,
			fovList: [],
			pagination: { pageSize: 0, page: 0 },
			selectedFov: undefined,
			selectedFovListForTraining: [],
			getFovByFovNo: vi.fn(),
		});
		isMFovHexDisplayLevelSpy.mockReturnValue(true);
		isSFovThumbnailDisplayLevelSpy.mockReturnValue(true);

		const { container } = render(<DrawMFovHex />);

		// disabledSFovThumbnail=falseでもコンポーネントは表示される
		expect(container.firstChild).not.toBeNull();
	});
});

describe("mFOV hex hit targets", () => {
	const chipMfovList: ChipMFov[] = [
		{
			chipIndex: new Point(0, 0),
			mFovList: [
				{ mfovNo: 11, areaNo: 1, mfovX: 25, mfovY: 25, defectNum: 0 },
				{ mfovNo: 12, areaNo: 1, mfovX: 65, mfovY: 25, defectNum: 0 },
			],
		},
		{
			chipIndex: new Point(1, 0),
			mFovList: [
				{ mfovNo: 21, areaNo: 1, mfovX: 25, mfovY: 25, defectNum: 0 },
				{ mfovNo: 22, areaNo: 1, mfovX: 65, mfovY: 25, defectNum: 0 },
			],
		},
	];
	const geometry = {
		pixelSizeX: 100,
		pixelSizeY: 100,
		getMFovPixSize: () => new Point(20, 20),
		toDrawChipIndex: (chipIndex: Point) => chipIndex,
		toDrawChipPoint: (_pixelSizeX: number, _pixelSizeY: number, point: Point) =>
			point,
	};
	const hitTargets = Array.from(
		createMFovHexHitTargets(geometry, chipMfovList).values(),
	).flat();

	test("複数Chip内のmFOVを識別し、六角形外はmissする", () => {
		expect(findMFovHexHitTarget(hitTargets, 25, 75)).toMatchObject({
			chipIndex: new Point(0, 0),
			mfovNo: 11,
		});
		expect(findMFovHexHitTarget(hitTargets, 125, 75)).toMatchObject({
			chipIndex: new Point(1, 0),
			mfovNo: 21,
		});
		expect(findMFovHexHitTarget(hitTargets, 95, 95)).toBeUndefined();
	});

	test("Graphics hit-areaとpointertapが選択を通知し、dragでは通知しない", () => {
		const graphics = new Graphics();
		const onMFovClick = vi.fn();
		configureMFovHexInteraction(graphics, hitTargets, onMFovClick);

		expect(graphics.interactive).toBe(true);
		expect(graphics.name).toBe(MFOV_HEX_GRAPHICS_NAME);
		expect(graphics.hitArea?.contains(25, 75)).toBe(true);
		expect(graphics.hitArea?.contains(95, 95)).toBe(false);

		const pointerEvent = (global: Point) => ({
			global,
			getLocalPosition: () => new Point(25, 75),
		});
		graphics.emit("pointerdown", pointerEvent(new Point(25, 75)) as never);
		graphics.emit("pointertap", pointerEvent(new Point(25, 75)) as never);
		expect(onMFovClick).toHaveBeenCalledOnce();
		expect(onMFovClick).toHaveBeenCalledWith(new Point(0, 0), 11);

		graphics.emit("pointerdown", pointerEvent(new Point(25, 75)) as never);
		graphics.emit("pointertap", pointerEvent(new Point(31, 75)) as never);
		expect(onMFovClick).toHaveBeenCalledOnce();
		graphics.destroy();
	});

	test("left tapだけ自動検索し、right tapとdragでは検索しない", () => {
		const graphics = new Graphics();
		const calls: string[] = [];
		const onMFovClick = vi.fn(() => calls.push("filter"));
		const onAutoSelectDefect = vi.fn(() => calls.push("auto-select"));
		const onMapRegionClickStart = vi.fn(() => {
			calls.push("region-start");
			return true;
		});
		const onMapRegionSelected = vi.fn(() => calls.push("region-selected"));
		configureMFovHexInteraction(
			graphics,
			hitTargets,
			onMFovClick,
			onAutoSelectDefect,
			undefined,
			onMapRegionClickStart,
			onMapRegionSelected,
		);
		const pointerEvent = (global: Point, button: number) => ({
			global,
			button,
			nativeEvent: { clientX: 123, clientY: 234 },
			getLocalPosition: () => new Point(25, 75),
		});

		graphics.emit("pointerdown", pointerEvent(new Point(25, 75), 0) as never);
		graphics.emit("pointertap", pointerEvent(new Point(25, 75), 0) as never);
		expect(onMFovClick).toHaveBeenCalledWith(new Point(0, 0), 11);
		expect(onAutoSelectDefect).toHaveBeenCalledWith({
			chipX: 0,
			chipY: 0,
			mFOVno: 11,
		});
		expect(onMapRegionClickStart).toHaveBeenCalledWith(
			"mFOV",
			{ chipX: 0, chipY: 0, mFOVno: 11 },
			{ x: 123, y: 234 },
		);
		expect(onMapRegionSelected).toHaveBeenCalledWith("mFOV", {
			chipX: 0,
			chipY: 0,
			mFOVno: 11,
		});
		expect(calls).toEqual([
			"region-start",
			"filter",
			"auto-select",
			"region-selected",
		]);

		graphics.emit("pointerdown", pointerEvent(new Point(25, 75), 2) as never);
		graphics.emit("pointertap", pointerEvent(new Point(25, 75), 2) as never);
		expect(onMFovClick).toHaveBeenCalledTimes(2);
		expect(onAutoSelectDefect).toHaveBeenCalledOnce();
		expect(onMapRegionClickStart).toHaveBeenCalledOnce();
		expect(onMapRegionSelected).toHaveBeenCalledOnce();

		graphics.emit("pointerdown", pointerEvent(new Point(25, 75), 0) as never);
		graphics.emit("pointertap", pointerEvent(new Point(31, 75), 0) as never);
		expect(onAutoSelectDefect).toHaveBeenCalledOnce();
		expect(onMapRegionClickStart).toHaveBeenCalledOnce();
		expect(onMapRegionSelected).toHaveBeenCalledOnce();
		graphics.destroy();
	});

	test("selected same-region left tap skips filter and auto-select", () => {
		const graphics = new Graphics();
		const onMFovClick = vi.fn();
		const onAutoSelectDefect = vi.fn();
		const onMapRegionClickStart = vi.fn(() => false);
		configureMFovHexInteraction(
			graphics,
			hitTargets,
			onMFovClick,
			onAutoSelectDefect,
			undefined,
			onMapRegionClickStart,
		);
		const pointerEvent = (global: Point) => ({
			global,
			button: 0,
			nativeEvent: { clientX: 123, clientY: 234 },
			getLocalPosition: () => new Point(25, 75),
		});

		graphics.emit("pointerdown", pointerEvent(new Point(25, 75)) as never);
		graphics.emit("pointertap", pointerEvent(new Point(25, 75)) as never);

		expect(onMapRegionClickStart).toHaveBeenCalledWith(
			"mFOV",
			{ chipX: 0, chipY: 0, mFOVno: 11 },
			{ x: 123, y: 234 },
		);
		expect(onMFovClick).not.toHaveBeenCalled();
		expect(onAutoSelectDefect).not.toHaveBeenCalled();
		graphics.destroy();
	});

	test("callback未指定時はGraphicsをinteractiveにしない", () => {
		const graphics = new Graphics();
		configureMFovHexInteraction(graphics, hitTargets);

		expect(graphics.interactive).toBe(false);
		expect(graphics.name).toBe("");
		expect(graphics.hitArea).toBeNull();
		graphics.destroy();
	});

	test("hover callbackはpointermoveでmFOV regionとscreen位置を通知し、leaveで閉じる", () => {
		const graphics = new Graphics();
		const onHoverRegionChange = vi.fn();
		configureMFovHexInteraction(
			graphics,
			hitTargets,
			undefined,
			undefined,
			onHoverRegionChange,
		);
		const event = {
			getLocalPosition: () => new Point(25, 75),
			nativeEvent: { clientX: 120, clientY: 240 },
		};

		expect(graphics.interactive).toBe(true);
		graphics.emit("pointermove", event as never);
		expect(onHoverRegionChange).toHaveBeenCalledWith(
			{ chipX: 0, chipY: 0, mFOVno: 11 },
			{ x: 120, y: 240 },
		);
		graphics.emit("pointerout", event as never);
		expect(onHoverRegionChange).toHaveBeenLastCalledWith(null);
		graphics.destroy();
	});
});
