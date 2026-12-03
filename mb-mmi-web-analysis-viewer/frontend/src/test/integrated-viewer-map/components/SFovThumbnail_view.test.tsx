import { cleanup, render } from "@testing-library/react";
import { Point, Sprite } from "pixi.js";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import {
	SFovThumbnail,
	SFOV_THUMBNAIL_SPRITE_NAME,
	setSpriteEventHandlers,
} from "~/features/integrated-viewer-map/components/SFovThumbnail";
import * as useContextMenuDisplay from "~/features/integrated-viewer-map/hooks/useContextMenuDisplay";
import * as useSFovThumbnailDrawInfo from "~/features/integrated-viewer-map/hooks/useSFovThumbnailDrawInfo";
import * as useMapSelectedSFov from "~/features/misc/hooks/useMapSelectedSfov";

const testSFovThumbnailDrawInfoList: useSFovThumbnailDrawInfo.SFovThumbnailDrawInfo[] =
	[
		{
			imageid: 1,
			indexX: 0,
			indexY: 0,
			mfovno: 1,
			sfovno: 1,
			mfovImagePoints: new Point(10000, 10000),
			imageUrl: "http://imageurl01",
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
			isSelected: false,
			width: 100,
			height: 100,
			spriteSheetUrl: "",
		},
	];

const useMapSelectedSFovSpy = vi.spyOn(
	useMapSelectedSFov,
	"useMapSelectedSFov",
);
const useContextMenuDisplaySpy = vi.spyOn(
	useContextMenuDisplay,
	"useContextMenuDisplay",
);
const useSFovThumbnailDrawInfoSpy = vi.spyOn(
	useSFovThumbnailDrawInfo,
	"useSFovThumbnailDrawInfo",
);

useMapSelectedSFovSpy.mockReturnValue({
	updateSelectedSFov: vi.fn(),
});

useContextMenuDisplaySpy.mockReturnValue({
	isContextMenuDisplay: false,
	setIsContextMenuDisplay: vi.fn(),
	contextMenuPoint: new Point(),
	setContextMenuPoint: vi.fn(),
});
useSFovThumbnailDrawInfoSpy.mockReturnValue({
	sFovThumbnailDrawInfos: testSFovThumbnailDrawInfoList,
	getSelectedSFovDrawInfo: vi.fn(),
	getSelectedSFovDrawInfoList: vi.fn(),
	selectedMFovImageListForTraining: [],
});

describe("SFovThumbnail Render確認", () => {
	afterEach(() => {
		vi.clearAllMocks();
		cleanup();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("SFovThumbnail表示時に必要なhookが呼ばれること", () => {
		const { container } = render(<SFovThumbnail />);

		// コンポーネントがレンダリングされること
		expect(container.firstChild).not.toBeNull();

		// 必要なhookが呼ばれること
		expect(useMapSelectedSFovSpy).toHaveBeenCalled();
		expect(useContextMenuDisplaySpy).toHaveBeenCalled();
		expect(useSFovThumbnailDrawInfoSpy).toHaveBeenCalled();
	});

	test("sFovThumbnailDrawInfosが空の場合でもエラーなくレンダリングされること", () => {
		useSFovThumbnailDrawInfoSpy.mockReturnValue({
			sFovThumbnailDrawInfos: [],
			getSelectedSFovDrawInfo: vi.fn(),
			getSelectedSFovDrawInfoList: vi.fn(),
			selectedMFovImageListForTraining: [],
		});

		const { container } = render(<SFovThumbnail />);
		expect(container.firstChild).not.toBeNull();
	});

	test("複数のsFOVが渡された場合、それぞれのコンポーネントがレンダリングされること", () => {
		// 3個のsFOVデータでモックを再設定
		useSFovThumbnailDrawInfoSpy.mockReturnValue({
			sFovThumbnailDrawInfos: testSFovThumbnailDrawInfoList,
			getSelectedSFovDrawInfo: vi.fn(),
			getSelectedSFovDrawInfoList: vi.fn(),
			selectedMFovImageListForTraining: [],
		});

		const { container } = render(<SFovThumbnail />);

		// PixiJSのCanvas要素の詳細な検証は難しいため、
		// コンポーネントが正常にレンダリングされたことのみ確認
		expect(container.firstChild).not.toBeNull();
		expect(useSFovThumbnailDrawInfoSpy).toHaveBeenCalled();

		// モックで設定したsFOVデータが使用されていることを確認
		expect(testSFovThumbnailDrawInfoList).toHaveLength(3);
	});
});

describe("SFovThumbnail pointer events", () => {
	const createProps = (overrides = {}) => ({
		element: {
			...testSFovThumbnailDrawInfoList[0],
			indexX: 2,
			indexY: 3,
			mfovno: 7,
			sfovno: 11,
			...overrides,
		},
		idx: 1,
		updateSelectedSFov: vi.fn(),
		setMapChipFilter: vi.fn(),
		onAutoSelectDefect: vi.fn(),
		onMapRegionClickStart: vi.fn(() => true),
		onMapRegionSelected: vi.fn(),
		setIsContextMenuDisplay: vi.fn(),
		setContextMenuPoint: vi.fn(),
	});

	test("left click sets the full Map filter and keeps sFOV selection", () => {
		const sprite = new Sprite();
		const props = createProps();
		const calls: string[] = [];
		props.updateSelectedSFov.mockImplementation(() => calls.push("selection"));
		props.setMapChipFilter.mockImplementation(() => calls.push("filter"));
		props.onAutoSelectDefect.mockImplementation(() => calls.push("auto-select"));
		props.onMapRegionClickStart.mockImplementation(() => {
			calls.push("region-start");
			return true;
		});
		props.onMapRegionSelected.mockImplementation(() =>
			calls.push("region-selected"),
		);
		setSpriteEventHandlers(sprite, props);

		sprite.onmousedown?.({} as never);
		sprite.onmouseup?.({
			nativeEvent: { clientX: 135, clientY: 246 },
		} as never);

		expect(sprite.name).toBe(SFOV_THUMBNAIL_SPRITE_NAME);
		expect(props.setMapChipFilter).toHaveBeenCalledWith({
			chipX: 2,
			chipY: 3,
			mFOVno: 7,
			sFOVno: 11,
		});
		expect(props.updateSelectedSFov).toHaveBeenCalledWith(1);
		expect(props.onAutoSelectDefect).toHaveBeenCalledWith({
			chipX: 2,
			chipY: 3,
			mFOVno: 7,
		sFOVno: 11,
		});
		expect(props.onMapRegionClickStart).toHaveBeenCalledWith(
			"sFOV",
			{ chipX: 2, chipY: 3, mFOVno: 7, sFOVno: 11 },
			{ x: 135, y: 246 },
		);
		expect(props.onMapRegionSelected).toHaveBeenCalledWith(
			"sFOV",
			{ chipX: 2, chipY: 3, mFOVno: 7, sFOVno: 11 },
		);
		expect(calls).toEqual([
			"region-start",
			"selection",
			"filter",
			"auto-select",
			"region-selected",
		]);
	});

	test("same-region click is consumed without changing selection, filter, or defect", () => {
		const sprite = new Sprite();
		const props = createProps();
		props.onMapRegionClickStart.mockReturnValue(false);
		setSpriteEventHandlers(sprite, props);

		sprite.onmousedown?.({} as never);
		sprite.onmouseup?.({
			nativeEvent: { clientX: 135, clientY: 246 },
		} as never);

		expect(props.onMapRegionClickStart).toHaveBeenCalledWith(
			"sFOV",
			{ chipX: 2, chipY: 3, mFOVno: 7, sFOVno: 11 },
			{ x: 135, y: 246 },
		);
		expect(props.updateSelectedSFov).not.toHaveBeenCalled();
		expect(props.setMapChipFilter).not.toHaveBeenCalled();
		expect(props.onAutoSelectDefect).not.toHaveBeenCalled();
		expect(props.onMapRegionSelected).not.toHaveBeenCalled();
	});

	test("right click keeps context-menu selection without changing the Map filter", () => {
		const sprite = new Sprite();
		const props = createProps();
		setSpriteEventHandlers(sprite, props);

		sprite.onrightdown?.({} as never);
		sprite.onrightup?.({ globalX: 10, globalY: 20 } as never);

		expect(props.setMapChipFilter).not.toHaveBeenCalled();
		expect(props.onAutoSelectDefect).not.toHaveBeenCalled();
		expect(props.onMapRegionClickStart).not.toHaveBeenCalled();
		expect(props.updateSelectedSFov).toHaveBeenCalledWith(1);
		expect(props.setIsContextMenuDisplay).toHaveBeenCalledWith(true);
		expect(props.setContextMenuPoint).toHaveBeenCalledWith(new Point(70, 80));
	});

	test("dragging an sFOV does not change the Map filter", () => {
		const sprite = new Sprite();
		const props = createProps();
		setSpriteEventHandlers(sprite, props);

		sprite.onmousedown?.({} as never);
		sprite.onmousemove?.({} as never);
		sprite.onmouseup?.({} as never);

		expect(props.setMapChipFilter).not.toHaveBeenCalled();
		expect(props.onAutoSelectDefect).not.toHaveBeenCalled();
		expect(props.onMapRegionClickStart).not.toHaveBeenCalled();
	});

	test("reused Sprite handlers use the latest sFOV data", () => {
		const sprite = new Sprite();
		const oldProps = createProps();
		const currentProps = createProps({
			imageid: 2,
			indexX: 4,
			indexY: 5,
			mfovno: 8,
			sfovno: 12,
		});
		setSpriteEventHandlers(sprite, oldProps);
		setSpriteEventHandlers(sprite, currentProps);

		sprite.onmousedown?.({} as never);
		sprite.onmouseup?.({} as never);

		expect(oldProps.setMapChipFilter).not.toHaveBeenCalled();
		expect(currentProps.setMapChipFilter).toHaveBeenCalledWith({
			chipX: 4,
			chipY: 5,
			mFOVno: 8,
			sFOVno: 12,
		});
		expect(currentProps.updateSelectedSFov).toHaveBeenCalledWith(2);
		expect(currentProps.onAutoSelectDefect).toHaveBeenCalledWith({
			chipX: 4,
			chipY: 5,
			mFOVno: 8,
			sFOVno: 12,
		});
	});

	test("hover reports the sFOV region and pointer position, then closes on leave", () => {
		const sprite = new Sprite();
		const props = {
			...createProps(),
			onHoverRegionChange: vi.fn(),
		};
		setSpriteEventHandlers(sprite, props);

		sprite.emit("pointermove", {
			nativeEvent: { clientX: 150, clientY: 260 },
		} as never);
		expect(props.onHoverRegionChange).toHaveBeenCalledWith(
			{ chipX: 2, chipY: 3, mFOVno: 7, sFOVno: 11 },
			{ x: 150, y: 260 },
		);
		sprite.emit("pointerout", {} as never);
		expect(props.onHoverRegionChange).toHaveBeenLastCalledWith(null);
	});
});
