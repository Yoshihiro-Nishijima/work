import { act, cleanup, renderHook } from "@testing-library/react";
import { Point } from "pixi.js";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import {
	INTEGRATED_VIEWER_MAP_TITLEBAR_HEIGHT,
	INTEGRATED_VIEWER_MENU_WIDTH,
} from "~/features/integrated-viewer-map/hooks/useMapAreaInfo";
import * as useSFovThumbnailDrawInfo from "~/features/integrated-viewer-map/hooks/useSFovThumbnailDrawInfo";
import * as useSelectedSFovImageIdList from "~/features/misc/hooks/useSelectedSFovImageIdList";
import * as usePickedFov from "~/features/s-fov-list/hooks/usePickedFov";
import { useRectSelecting } from "~/features/training-mode/hooks/useRectSelecting";
import * as useViewport from "~/features/training-mode/hooks/useViewport";

const TRAINING_MODE_MENU_WIDTH = 100;

const sFovThumbnailDrawInfoList = [
	{
		imageid: 1,
		indexX: 0,
		indexY: 0,
		mfovno: 1,
		sfovno: 1,
		mfovImagePoints: new Point(10000, 10000),
		imageUrl: "http://imageurl01",
		texture: undefined,
		isSelected: false,
		width: 100,
		height: 100,
		spriteSheetUrl: "",
	},
	{
		imageid: 2,
		indexX: 0,
		indexY: 0,
		mfovno: 1,
		sfovno: 2,
		mfovImagePoints: new Point(9900, 10000),
		imageUrl: "http://imageurl02",
		texture: undefined,
		isSelected: false,
		width: 100,
		height: 100,
		spriteSheetUrl: "",
	},
	{
		imageid: 3,
		indexX: 0,
		indexY: 0,
		mfovno: 1,
		sfovno: 3,
		mfovImagePoints: new Point(9950, 10100),
		imageUrl: "http://imageurl03",
		texture: undefined,
		isSelected: false,
		width: 100,
		height: 100,
		spriteSheetUrl: "",
	},
	{
		imageid: 4,
		indexX: 0,
		indexY: 0,
		mfovno: 1,
		sfovno: 4,
		mfovImagePoints: new Point(10050, 10100),
		imageUrl: "http://imageurl04",
		texture: undefined,
		isSelected: false,
		width: 100,
		height: 100,
		spriteSheetUrl: "",
	},
	{
		imageid: 5,
		indexX: 0,
		indexY: 0,
		mfovno: 1,
		sfovno: 5,
		mfovImagePoints: new Point(10100, 10000),
		imageUrl: "http://imageurl05",
		texture: undefined,
		isSelected: false,
		width: 100,
		height: 100,
		spriteSheetUrl: "",
	},
	{
		imageid: 6,
		indexX: 0,
		indexY: 0,
		mfovno: 1,
		sfovno: 6,
		mfovImagePoints: new Point(10050, 9900),
		imageUrl: "http://imageurl06",
		texture: undefined,
		isSelected: false,
		width: 100,
		height: 100,
		spriteSheetUrl: "",
	},
	{
		imageid: 7,
		indexX: 0,
		indexY: 0,
		mfovno: 1,
		sfovno: 7,
		mfovImagePoints: new Point(9950, 9900),
		imageUrl: "http://imageurl07",
		texture: undefined,
		isSelected: false,
		width: 100,
		height: 100,
		spriteSheetUrl: "",
	},
	{
		imageid: 8,
		indexX: 0,
		indexY: 0,
		mfovno: 1,
		sfovno: 8,
		mfovImagePoints: new Point(9800, 10000),
		imageUrl: "http://imageurl08",
		texture: undefined,
		isSelected: false,
		width: 100,
		height: 100,
		spriteSheetUrl: "",
	},
	{
		imageid: 9,
		indexX: 0,
		indexY: 0,
		mfovno: 1,
		sfovno: 9,
		mfovImagePoints: new Point(9850, 10100),
		imageUrl: "http://imageurl08",
		texture: undefined,
		isSelected: false,
		width: 100,
		height: 100,
		spriteSheetUrl: "",
	},
	{
		imageid: 10,
		indexX: 0,
		indexY: 0,
		mfovno: 1,
		sfovno: 10,
		mfovImagePoints: new Point(9900, 10200),
		imageUrl: "http://imageurl08",
		texture: undefined,
		isSelected: false,
		width: 100,
		height: 100,
		spriteSheetUrl: "",
	},
	{
		imageid: 11,
		indexX: 0,
		indexY: 0,
		mfovno: 1,
		sfovno: 11,
		mfovImagePoints: new Point(10000, 10200),
		imageUrl: "http://imageurl08",
		texture: undefined,
		isSelected: false,
		width: 100,
		height: 100,
		spriteSheetUrl: "",
	},
	{
		imageid: 12,
		indexX: 0,
		indexY: 0,
		mfovno: 1,
		sfovno: 12,
		mfovImagePoints: new Point(10100, 10200),
		imageUrl: "http://imageurl08",
		texture: undefined,
		isSelected: false,
		width: 100,
		height: 100,
		spriteSheetUrl: "",
	},
	{
		imageid: 13,
		indexX: 0,
		indexY: 0,
		mfovno: 1,
		sfovno: 13,
		mfovImagePoints: new Point(10150, 10100),
		imageUrl: "http://imageurl08",
		texture: undefined,
		isSelected: false,
		width: 100,
		height: 100,
		spriteSheetUrl: "",
	},
	{
		imageid: 14,
		indexX: 0,
		indexY: 0,
		mfovno: 1,
		sfovno: 14,
		mfovImagePoints: new Point(10200, 10000),
		imageUrl: "http://imageurl08",
		texture: undefined,
		isSelected: false,
		width: 100,
		height: 100,
		spriteSheetUrl: "",
	},
	{
		imageid: 15,
		indexX: 0,
		indexY: 0,
		mfovno: 1,
		sfovno: 15,
		mfovImagePoints: new Point(10150, 9900),
		imageUrl: "http://imageurl08",
		texture: undefined,
		isSelected: false,
		width: 100,
		height: 100,
		spriteSheetUrl: "",
	},
	{
		imageid: 16,
		indexX: 0,
		indexY: 0,
		mfovno: 1,
		sfovno: 16,
		mfovImagePoints: new Point(10100, 9800),
		imageUrl: "http://imageurl08",
		texture: undefined,
		isSelected: false,
		width: 100,
		height: 100,
		spriteSheetUrl: "",
	},
	{
		imageid: 17,
		indexX: 0,
		indexY: 0,
		mfovno: 1,
		sfovno: 17,
		mfovImagePoints: new Point(10000, 9800),
		imageUrl: "http://imageurl08",
		texture: undefined,
		isSelected: false,
		width: 100,
		height: 100,
		spriteSheetUrl: "",
	},
	{
		imageid: 18,
		indexX: 0,
		indexY: 0,
		mfovno: 1,
		sfovno: 18,
		mfovImagePoints: new Point(9900, 9800),
		imageUrl: "http://imageurl08",
		texture: undefined,
		isSelected: false,
		width: 100,
		height: 100,
		spriteSheetUrl: "",
	},
	{
		imageid: 19,
		indexX: 0,
		indexY: 0,
		mfovno: 1,
		sfovno: 19,
		mfovImagePoints: new Point(9850, 9900),
		imageUrl: "http://imageurl08",
		texture: undefined,
		isSelected: false,
		width: 100,
		height: 100,
		spriteSheetUrl: "",
	},
];

const useViewportSpy = vi.spyOn(useViewport, "useViewport");
const toWorld = vi.fn(
	(x: number, y: number) =>
		new Point(
			x + (INTEGRATED_VIEWER_MENU_WIDTH + TRAINING_MODE_MENU_WIDTH),
			y + INTEGRATED_VIEWER_MAP_TITLEBAR_HEIGHT,
		),
);
const useViewportSpyDefault = {
	viewport: undefined,
	setViewport: vi.fn(),
	toWorld,
};

const useSFovThumbnailDrawInfoSpy = vi.spyOn(
	useSFovThumbnailDrawInfo,
	"useSFovThumbnailDrawInfo",
);
const useSFovThumbnailDrawInfoSpyDefault = {
	sFovThumbnailDrawInfos: sFovThumbnailDrawInfoList,
	getSelectedSFovDrawInfo: vi.fn(),
	getSelectedSFovDrawInfoList: vi.fn(),
	selectedMFovImageListForTraining: [],
};
useSFovThumbnailDrawInfoSpy.mockReturnValue(useSFovThumbnailDrawInfoSpyDefault);

const useSelectedSFovImageIdListSpy = vi.spyOn(
	useSelectedSFovImageIdList,
	"useSelectedSFovImageIdList",
);
const addById = vi.fn();
const useSelectedSFovImageIdListSpyDefault = {
	add: vi.fn(),
	addById,
	addAll: vi.fn(),
	remove: vi.fn(),
	removeAll: vi.fn(),
	toggle: vi.fn(),
};
useSelectedSFovImageIdListSpy.mockReturnValue(
	useSelectedSFovImageIdListSpyDefault,
);

const getPickedFovImageIdListAtomSpy = vi.spyOn(
	usePickedFov.getPickedFovImageIdListAtom,
	"read",
);

describe("useRectSelecting", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		useViewportSpy.mockReset();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("useRectSelecting プロパティの初期値確認", () => {
		const { result } = renderHook(() => useRectSelecting(), {
			wrapper,
		});

		expect(result.current.isRectSelecting).toBeFalsy();
		expect(result.current.rectSelectingPointStart).toBeUndefined();
		expect(result.current.rectSelectingPointEnd).toBeUndefined();
	});

	test("onMouseMoveCapture toWorldがundefinedの場合、何もしない", () => {
		useViewportSpy.mockReturnValue({
			...useViewportSpyDefault,
			toWorld: vi.fn(() => undefined),
		});

		const { result } = renderHook(() => useRectSelecting(), {
			wrapper,
		});

		const mouseEvent = new MouseEvent("move", {
			buttons: 1,
			ctrlKey: false,
			clientX: 10,
			clientY: 20,
		});

		act(() => {
			result.current.onMouseMoveCapture(mouseEvent, 100);
		});

		expect(result.current.isRectSelecting).toBeFalsy();
		expect(result.current.rectSelectingPointStart).toBeUndefined();
		expect(result.current.rectSelectingPointEnd).toBeUndefined();
	});

	test("onMouseMoveCapture ctrl押下なしの場合、範囲選択解除する", () => {
		useViewportSpy.mockReturnValue(useViewportSpyDefault);

		const { result } = renderHook(() => useRectSelecting(), {
			wrapper,
		});
		const mouseEvent = new MouseEvent("move", {
			buttons: 1,
			ctrlKey: false,
			clientX: 10,
			clientY: 20,
		});
		act(() => {
			result.current.onMouseMoveCapture(mouseEvent, 100);
		});

		expect(result.current.isRectSelecting).toBeFalsy();
		expect(result.current.rectSelectingPointStart).toBeUndefined();
		expect(result.current.rectSelectingPointEnd).toBeUndefined();
	});

	test("onMouseMoveCapture ctrl押下あり、マウスボタン押下中でない場合、範囲選択解除する", () => {
		useViewportSpy.mockReturnValue(useViewportSpyDefault);

		const { result } = renderHook(() => useRectSelecting(), {
			wrapper,
		});
		const mouseEvent = new MouseEvent("move", {
			buttons: 0,
			ctrlKey: true,
			clientX: 10,
			clientY: 20,
		});
		act(() => {
			result.current.onMouseMoveCapture(mouseEvent, 100);
		});

		expect(result.current.isRectSelecting).toBeTruthy();
		expect(result.current.rectSelectingPointStart).toBeUndefined();
		expect(result.current.rectSelectingPointEnd).toBeUndefined();
	});

	test("onMouseMoveCapture 範囲選択開始", () => {
		useViewportSpy.mockReturnValue(useViewportSpyDefault);

		const { result } = renderHook(() => useRectSelecting(), {
			wrapper,
		});

		const clientX = 300;
		const clientY = 400;
		const mouseEvent = new MouseEvent("move", {
			buttons: 1,
			ctrlKey: true,
			clientX,
			clientY,
		});
		const expectPoint = new Point(clientX, clientY);
		act(() => {
			result.current.onMouseMoveCapture(mouseEvent, TRAINING_MODE_MENU_WIDTH);
		});

		expect(result.current.isRectSelecting).toBeTruthy();
		expect(result.current.rectSelectingPointStart).toStrictEqual(expectPoint);
		expect(result.current.rectSelectingPointEnd).toStrictEqual(expectPoint);
	});

	test("onMouseMoveCapture 範囲選択中", () => {
		useViewportSpy.mockReturnValue(useViewportSpyDefault);

		const { result } = renderHook(() => useRectSelecting(), {
			wrapper,
		});
		const startClientX = 300;
		const startClientY = 500;
		const endClientX = 400;
		const endClientY = 600;
		const startMouseEvent = new MouseEvent("move", {
			buttons: 1,
			ctrlKey: true,
			clientX: startClientX,
			clientY: startClientY,
		});
		const endMouseEvent = new MouseEvent("move", {
			buttons: 1,
			ctrlKey: true,
			clientX: endClientX,
			clientY: endClientY,
		});
		const expectStartPoint = new Point(startClientX, startClientY);
		const expectEndPoint = new Point(endClientX, endClientY);
		act(() => {
			result.current.onMouseMoveCapture(
				startMouseEvent,
				TRAINING_MODE_MENU_WIDTH,
			);
		});
		act(() => {
			result.current.onMouseMoveCapture(
				endMouseEvent,
				TRAINING_MODE_MENU_WIDTH,
			);
		});
		expect(result.current.isRectSelecting).toBeTruthy();
		expect(result.current.rectSelectingPointStart).toEqual(expectStartPoint);
		expect(result.current.rectSelectingPointEnd).toEqual(expectEndPoint);
	});

	test("onMouseMoveCapture 範囲選択終了", () => {
		useViewportSpy.mockReturnValue(useViewportSpyDefault);
		const { result } = renderHook(() => useRectSelecting(), {
			wrapper,
		});
		const startMouseEvent = new MouseEvent("move", {
			buttons: 1,
			ctrlKey: true,
			clientX: 10,
			clientY: 20,
		});
		const endMouseEvent = new MouseEvent("move", {
			buttons: 1,
			ctrlKey: false,
			clientX: 10,
			clientY: 20,
		});
		act(() => {
			result.current.onMouseMoveCapture(
				startMouseEvent,
				TRAINING_MODE_MENU_WIDTH,
			);
		});
		act(() => {
			result.current.onMouseMoveCapture(
				endMouseEvent,
				TRAINING_MODE_MENU_WIDTH,
			);
		});
		expect(result.current.isRectSelecting).toBeFalsy();
		expect(result.current.rectSelectingPointStart).toBeUndefined();
		expect(result.current.rectSelectingPointEnd).toBeUndefined();
	});

	test("onMouseUpCapture マウスボタン押下していない場合、何もしない", () => {
		useViewportSpy.mockReturnValue(useViewportSpyDefault);
		const { result } = renderHook(() => useRectSelecting(), {
			wrapper,
		});
		const startClientX = 9960;
		const startClientY = 10050;
		const startMouseEvent = new MouseEvent("move", {
			buttons: 0,
			ctrlKey: true,
			clientX: startClientX,
			clientY: startClientY,
		});

		act(() => {
			result.current.onMouseUpCapture(startMouseEvent);
		});

		expect(addById).not.toBeCalled();
		expect(result.current.rectSelectingPointStart).toBeUndefined();
		expect(result.current.rectSelectingPointEnd).toBeUndefined();
	});

	test("onMouseUpCapture マウスボタン押下中かつrectSelectingPointStart/Endがnullの場合、何もしない", () => {
		useViewportSpy.mockReturnValue(useViewportSpyDefault);
		const { result } = renderHook(() => useRectSelecting(), {
			wrapper,
		});
		const startClientX = 9960;
		const startClientY = 10050;
		const startMouseEvent = new MouseEvent("move", {
			buttons: 1,
			ctrlKey: true,
			clientX: startClientX,
			clientY: startClientY,
		});

		act(() => {
			result.current.onMouseUpCapture(startMouseEvent);
		});

		expect(addById).not.toBeCalled();
		expect(result.current.rectSelectingPointStart).toBeUndefined();
		expect(result.current.rectSelectingPointEnd).toBeUndefined();
	});

	test("onMouseUpCapture 左上から右下に向けて範囲選択", () => {
		useViewportSpy.mockReturnValue(useViewportSpyDefault);
		const { result } = renderHook(() => useRectSelecting(), {
			wrapper,
		});
		const startClientX = 9960;
		const startClientY = 9950;
		const endClientX = 10060;
		const endClientY = 10050;
		const startMouseEvent = new MouseEvent("move", {
			buttons: 1,
			ctrlKey: true,
			clientX: startClientX,
			clientY: startClientY,
		});
		const endMouseEvent = new MouseEvent("move", {
			buttons: 1,
			ctrlKey: true,
			clientX: endClientX,
			clientY: endClientY,
		});
		const mouseUpEvent = new MouseEvent("mouseup", {
			buttons: 0,
			ctrlKey: false,
			clientX: endClientX,
			clientY: endClientY,
		});
		act(() => {
			result.current.onMouseMoveCapture(
				startMouseEvent,
				TRAINING_MODE_MENU_WIDTH,
			);
		});
		act(() => {
			result.current.onMouseMoveCapture(
				endMouseEvent,
				TRAINING_MODE_MENU_WIDTH,
			);
		});
		act(() => {
			result.current.onMouseUpCapture(mouseUpEvent);
		});

		expect(addById).toBeCalledWith([1, 2, 6, 7]);
		expect(result.current.rectSelectingPointStart).toBeUndefined();
		expect(result.current.rectSelectingPointEnd).toBeUndefined();
	});

	test("onMouseUpCapture 左下から右上に向けて範囲選択", () => {
		useViewportSpy.mockReturnValue(useViewportSpyDefault);
		const { result } = renderHook(() => useRectSelecting(), {
			wrapper,
		});
		const startClientX = 9960;
		const startClientY = 10050;
		const endClientX = 10060;
		const endClientY = 9950;
		const startMouseEvent = new MouseEvent("move", {
			buttons: 1,
			ctrlKey: true,
			clientX: startClientX,
			clientY: startClientY,
		});
		const endMouseEvent = new MouseEvent("move", {
			buttons: 1,
			ctrlKey: true,
			clientX: endClientX,
			clientY: endClientY,
		});
		const mouseUpEvent = new MouseEvent("mouseup", {
			buttons: 0,
			ctrlKey: false,
			clientX: endClientX,
			clientY: endClientY,
		});
		act(() => {
			result.current.onMouseMoveCapture(
				startMouseEvent,
				TRAINING_MODE_MENU_WIDTH,
			);
		});
		act(() => {
			result.current.onMouseMoveCapture(
				endMouseEvent,
				TRAINING_MODE_MENU_WIDTH,
			);
		});
		act(() => {
			result.current.onMouseUpCapture(mouseUpEvent);
		});

		expect(addById).toBeCalledWith([1, 2, 6, 7]);
		expect(result.current.rectSelectingPointStart).toBeUndefined();
		expect(result.current.rectSelectingPointEnd).toBeUndefined();
	});

	test("onMouseUpCapture 右上から左下に向けて範囲選択", () => {
		useViewportSpy.mockReturnValue(useViewportSpyDefault);
		const { result } = renderHook(() => useRectSelecting(), {
			wrapper,
		});
		const startClientX = 10060;
		const startClientY = 9950;
		const endClientX = 9960;
		const endClientY = 10050;
		const startMouseEvent = new MouseEvent("move", {
			buttons: 1,
			ctrlKey: true,
			clientX: startClientX,
			clientY: startClientY,
		});
		const endMouseEvent = new MouseEvent("move", {
			buttons: 1,
			ctrlKey: true,
			clientX: endClientX,
			clientY: endClientY,
		});
		const mouseUpEvent = new MouseEvent("mouseup", {
			buttons: 0,
			ctrlKey: false,
			clientX: endClientX,
			clientY: endClientY,
		});
		act(() => {
			result.current.onMouseMoveCapture(
				startMouseEvent,
				TRAINING_MODE_MENU_WIDTH,
			);
		});
		act(() => {
			result.current.onMouseMoveCapture(
				endMouseEvent,
				TRAINING_MODE_MENU_WIDTH,
			);
		});
		act(() => {
			result.current.onMouseUpCapture(mouseUpEvent);
		});

		expect(addById).toBeCalledWith([1, 2, 6, 7]);
		expect(result.current.rectSelectingPointStart).toBeUndefined();
		expect(result.current.rectSelectingPointEnd).toBeUndefined();
	});

	test("onMouseUpCapture 右下から左上に向けて範囲選択", () => {
		useViewportSpy.mockReturnValue(useViewportSpyDefault);
		const { result } = renderHook(() => useRectSelecting(), {
			wrapper,
		});
		const startClientX = 10060;
		const startClientY = 9950;
		const endClientX = 9960;
		const endClientY = 10050;
		const startMouseEvent = new MouseEvent("move", {
			buttons: 1,
			ctrlKey: true,
			clientX: startClientX,
			clientY: startClientY,
		});
		const endMouseEvent = new MouseEvent("move", {
			buttons: 1,
			ctrlKey: true,
			clientX: endClientX,
			clientY: endClientY,
		});
		const mouseUpEvent = new MouseEvent("mouseup", {
			buttons: 0,
			ctrlKey: false,
			clientX: endClientX,
			clientY: endClientY,
		});
		act(() => {
			result.current.onMouseMoveCapture(
				startMouseEvent,
				TRAINING_MODE_MENU_WIDTH,
			);
		});
		act(() => {
			result.current.onMouseMoveCapture(
				endMouseEvent,
				TRAINING_MODE_MENU_WIDTH,
			);
		});
		act(() => {
			result.current.onMouseUpCapture(mouseUpEvent);
		});

		expect(addById).toBeCalledWith([1, 2, 6, 7]);
		expect(result.current.rectSelectingPointStart).toBeUndefined();
		expect(result.current.rectSelectingPointEnd).toBeUndefined();
	});

	test("onMouseUpCapture picked", () => {
		useViewportSpy.mockReturnValue(useViewportSpyDefault);
		getPickedFovImageIdListAtomSpy.mockReturnValue([1, 2]);

		const { result } = renderHook(() => useRectSelecting(), {
			wrapper,
		});

		const startClientX = 9960;
		const startClientY = 9950;
		const endClientX = 10060;
		const endClientY = 10050;
		const startMouseEvent = new MouseEvent("move", {
			buttons: 1,
			ctrlKey: true,
			clientX: startClientX,
			clientY: startClientY,
		});
		const endMouseEvent = new MouseEvent("move", {
			buttons: 1,
			ctrlKey: true,
			clientX: endClientX,
			clientY: endClientY,
		});
		const mouseUpEvent = new MouseEvent("mouseup", {
			buttons: 0,
			ctrlKey: false,
			clientX: endClientX,
			clientY: endClientY,
		});
		act(() => {
			result.current.onMouseMoveCapture(
				startMouseEvent,
				TRAINING_MODE_MENU_WIDTH,
			);
		});
		act(() => {
			result.current.onMouseMoveCapture(
				endMouseEvent,
				TRAINING_MODE_MENU_WIDTH,
			);
		});
		act(() => {
			result.current.onMouseUpCapture(mouseUpEvent);
		});

		expect(addById).toBeCalledWith([1, 2]);
		expect(result.current.rectSelectingPointStart).toBeUndefined();
		expect(result.current.rectSelectingPointEnd).toBeUndefined();
	});
});
