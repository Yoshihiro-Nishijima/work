import { cleanup, render } from "@testing-library/react";
import {
	Container as PixiContainer,
	EventBoundary,
	Graphics,
	Point,
	Rectangle,
} from "pixi.js";
import { afterEach, describe, expect, test, vi } from "vitest";

vi.mock("@pixi/react", () => {
	type Props = Record<string, unknown> & {
		children?: import("react").ReactNode;
	};
	return {
		Container: ({ children, ...props }: Props) => (
			<div data-testid="pixi-container" data-props={JSON.stringify(props)}>
				{children ?? null}
			</div>
		),
		Sprite: (props: Props) => (
			<div data-testid="pixi-sprite" data-props={JSON.stringify(props)} />
		),
	};
});

const useAtomValueMock = vi.fn();
vi.mock("jotai", async () => {
	const actual = await vi.importActual<typeof import("jotai")>("jotai");
	return {
		...actual,
		useAtomValue: (...args: unknown[]) => useAtomValueMock(...args),
	};
});

import * as PIXI from "pixi.js";
import { Pin } from "~/features/integrated-viewer-map/components/Pin";
import * as usePinInfoModule from "~/features/integrated-viewer-map/hooks/usePinInfo";

const usePinInfoSpy = vi.spyOn(usePinInfoModule, "usePinInfo");

const mockTexture = {
	__mockTexture: true,
	src: "assets/location_on_24px.svg",
} as unknown as PIXI.Texture;
vi.spyOn(PIXI.Texture, "from").mockReturnValue(mockTexture);

describe("Pin コンポーネントのテスト", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("pinPoint が設定されている場合、Sprite がレンダリングされ適切な props が渡される", () => {
		const pinPoint = new Point(100, 100);
		const pinSize = 50;

		usePinInfoSpy.mockReturnValue({
			pinPoint,
			setPinPoint: vi.fn(),
		});
		useAtomValueMock.mockReturnValue(pinSize);

		const { queryByTestId } = render(<Pin />);

		expect(queryByTestId("pixi-container")).not.toBeNull();
		const containerProps = JSON.parse(
			queryByTestId("pixi-container")?.getAttribute("data-props") || "{}",
		);
		expect(containerProps.eventMode).toBe("none");

		const sprite = queryByTestId("pixi-sprite");
		expect(sprite).not.toBeNull();

		const props = JSON.parse(sprite?.getAttribute("data-props") || "{}");
		expect(props.x).toBe(pinPoint.x - pinSize / 2);
		expect(props.y).toBe(pinPoint.y - pinSize);
		expect(props.width).toBe(pinSize);
		expect(props.height).toBe(pinSize);
		expect(props.texture?.__mockTexture).toBe(true);
	});

	test("pinPoint が undefined の場合、Sprite はレンダリングされない", () => {
		usePinInfoSpy.mockReturnValue({
			pinPoint: undefined,
			setPinPoint: vi.fn(),
		});
		useAtomValueMock.mockReturnValue(50);

		const { queryByTestId } = render(<Pin />);

		expect(queryByTestId("pixi-container")).not.toBeNull();
		expect(queryByTestId("pixi-sprite")).toBeNull();
	});

	test("Pin subtreeを除外すると、同じ位置の背面Defectがhit-testされる", () => {
		const viewport = new PixiContainer();
		viewport.eventMode = "static";
		viewport.hitArea = new Rectangle(0, 0, 100, 100);

		const defect = new Graphics();
		defect.beginFill(0xff0000).drawCircle(25, 25, 10).endFill();
		defect.name = "DefectGraphics";
		defect.eventMode = "static";

		const pin = new PixiContainer();
		pin.eventMode = "none";
		const pinSprite = new Graphics();
		pinSprite.beginFill(0x000000).drawRect(15, 15, 20, 20).endFill();
		pin.addChild(pinSprite);

		viewport.addChild(defect, pin);

		expect(new EventBoundary(viewport).hitTest(25, 25)).toBe(defect);
	});
});