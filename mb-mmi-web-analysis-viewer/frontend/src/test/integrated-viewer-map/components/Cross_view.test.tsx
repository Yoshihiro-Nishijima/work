import { cleanup, render, screen } from "@testing-library/react";
import type React from "react";
import {
	afterAll,
	afterEach,
	beforeEach,
	describe,
	expect,
	test,
	vi,
} from "vitest";
import * as useSFov from "~/features/integrated-viewer-map/hooks/useSFov";
import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

// Material-UIコンポーネントのモック
const namespace = "Cross_view.test";

vi.mock("@mui/material/Tooltip", () => {
	const handle = defineComponentCapture("Tooltip", {
		testId: "tooltip-mock",
		renderLabel: (props) => {
			// children を持つ場合はそれをレンダリング
			const p = props as { children?: React.ReactNode };
			return p.children ?? "TOOLTIP";
		},
		namespace: "Cross_view.test",
	});
	registerToGlobalRegistry(handle);
	return { default: handle.comp };
});

vi.mock("@mui/icons-material/Add", () => ({
	default: ({ sx }: { sx?: Record<string, string> }) => (
		<div data-testid="cross-icon" data-sx={JSON.stringify(sx)} />
	),
}));

import { Cross } from "~/features/integrated-viewer-map/components/Cross";

// テスト用の定数定義

// 実装側で定義されているクロスアイコンのサイズ(px)
const CROSS_ICON_SIZE = 50;
// getSpecifiedCoordForCanvasが返すtop座標、left座標のモック値
const CROSS_POSITION_TOP = 100;
const CROSS_POSITION_LEFT = 100;

// Crossコンポーネントに渡すprops
// SEMイメージのサイズ
const semSize = { width: 10, height: 10 };
// top位置
const topProp = 0;
// left位置
const leftProp = 0;
// 拡大率
const scale = 0.2;
// z-index値
const zIndexProp = 11;

const useSFovSpy = vi.spyOn(useSFov, "useSFov");
const getSpecifiedCoordForCanvas = vi
	.fn()
	.mockReturnValue({ left: CROSS_POSITION_LEFT, top: CROSS_POSITION_TOP });
const useSFovSpyDefault = {
	chipX: 1,
	chipY: 2,
	sFovX: 3140210,
	sFovY: 7698030,
	setChipX: vi.fn(),
	setChipY: vi.fn(),
	setSFovX: vi.fn(),
	setSFovY: vi.fn(),
	setMfovnoAndSfovno: vi.fn(),
	notFoundSFov: false,
	setIsSpecifiedCoordInSelectedSFov: vi.fn(),
	isSpecifiedCoordInSFov: true,
	getSpecifiedCoordForCanvas,
};

describe("Cross Render確認", () => {
	beforeEach(() => {
		useSFovSpy.mockReturnValue(useSFovSpyDefault);
		resetGlobalCaptureRegistry(namespace);
	});
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		useSFovSpy.mockReset();
	});
	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	test("Cross Addアイコン描画確認", () => {
		render(
			<Cross
				semSize={semSize}
				zIndex={zIndexProp}
				top={topProp}
				left={leftProp}
				scale={scale}
			/>,
		);

		expect(getSpecifiedCoordForCanvas).toBeCalledWith(semSize);

		const tooltip = getFromGlobalRegistry("Tooltip", "Cross_view.test");
		const captured = tooltip?.getCaptured() ?? [];
		expect(captured).toHaveLength(1);
		const tooltipProps = captured[0] as Record<string, unknown>;
		expect(tooltipProps.title).toBe("3140210, 7698030");

		const child = tooltipProps.children as React.ReactElement | undefined;
		const childStyle = child?.props?.style ?? {};
		expect(childStyle.top).toBe(
			topProp + CROSS_POSITION_TOP * scale - CROSS_ICON_SIZE / 2,
		);
		expect(childStyle.left).toBe(
			leftProp + CROSS_POSITION_LEFT * scale - CROSS_ICON_SIZE / 2,
		);
		expect(childStyle.width).toBe(`${CROSS_ICON_SIZE}px`);
		expect(childStyle.height).toBe(`${CROSS_ICON_SIZE}px`);
		expect(childStyle.zIndex).toBe(zIndexProp);

		const crossIcon = screen.getByTestId("cross-icon");
		expect(crossIcon).toBeDefined();
		const iconSx = JSON.parse(crossIcon.getAttribute("data-sx") ?? "{}");
		expect(iconSx.width).toBe(`${CROSS_ICON_SIZE}px`);
		expect(iconSx.height).toBe(`${CROSS_ICON_SIZE}px`);
		expect(iconSx.color).toBe("lime");
	});

	test("Cross isSpecifiedCoordInSFovがfalseの場合、Addアイコンを表示しない", () => {
		useSFovSpy.mockReturnValue({
			...useSFovSpyDefault,
			isSpecifiedCoordInSFov: false,
		});
		const { container } = render(
			<Cross
				semSize={semSize}
				zIndex={zIndexProp}
				top={topProp}
				left={leftProp}
				scale={scale}
			/>,
		);

		expect(getSpecifiedCoordForCanvas).not.toBeCalled();
		expect(container.firstChild).toBeNull();
		expect(screen.queryByTestId("cross-icon")).toBeNull();
	});

	test("Cross semSize.widthが0の場合、Addアイコンを表示しない", () => {
		const { container } = render(
			<Cross
				semSize={{ width: 0, height: 10 }}
				zIndex={zIndexProp}
				top={topProp}
				left={leftProp}
				scale={scale}
			/>,
		);

		expect(getSpecifiedCoordForCanvas).not.toBeCalled();
		expect(container.firstChild).toBeNull();
		expect(screen.queryByTestId("cross-icon")).toBeNull();
	});

	test("Cross semSize.heightが0の場合、Addアイコンを表示しない", () => {
		const { container } = render(
			<Cross
				semSize={{ width: 10, height: 0 }}
				zIndex={zIndexProp}
				top={topProp}
				left={leftProp}
				scale={scale}
			/>,
		);

		expect(getSpecifiedCoordForCanvas).not.toBeCalled();
		expect(container.firstChild).toBeNull();
		expect(screen.queryByTestId("cross-icon")).toBeNull();
	});
});
