import { cleanup, render } from "@testing-library/react";
import { Point } from "pixi.js";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

const namespace = "PositionButton_view.test";

// MUI のコンポーネントをモックして props を捕捉
vi.mock("@mui/material", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@mui/material")>();

	const boxHandle = defineComponentCapture("Box", {
		testId: "box-mock",
		renderLabel: (props) => {
			const p = props as { children?: React.ReactNode };
			return p.children ?? "BOX";
		},
		namespace: "PositionButton_view.test",
	});
	const iconButtonHandle = defineComponentCapture("IconButton", {
		testId: "iconbutton-mock",
		renderLabel: (props) => {
			const p = props as { children?: React.ReactNode };
			return p.children ?? "ICONBUTTON";
		},
		namespace: "PositionButton_view.test",
	});
	const tooltipHandle = defineComponentCapture("Tooltip", {
		testId: "tooltip-mock",
		renderLabel: (props) => {
			const p = props as { children?: React.ReactNode };
			return p.children ?? "TOOLTIP";
		},
		namespace: "PositionButton_view.test",
	});

	registerToGlobalRegistry(boxHandle);
	registerToGlobalRegistry(iconButtonHandle);
	registerToGlobalRegistry(tooltipHandle);

	return {
		...actual,
		Box: boxHandle.comp,
		IconButton: iconButtonHandle.comp,
		Tooltip: tooltipHandle.comp,
	};
});

vi.mock("@mui/icons-material/GpsFixed", () => {
	const iconHandle = defineComponentCapture("GpsFixedIcon", {
		testId: "gpsfixedicon-mock",
		renderLabel: () => "GPSICON",
		namespace: "PositionButton_view.test",
	});
	registerToGlobalRegistry(iconHandle);
	return {
		default: iconHandle.comp,
	};
});
import { PositionButton } from "~/features/integrated-viewer-map/components/PositionButton";
import * as useMapInfo from "~/features/integrated-viewer-map/hooks/useMapInfo";

const bottomPosition = "260px";
const rightPosition = "130px";

const useMapDisplaySpy = vi.spyOn(useMapInfo, "useMapDisplay");
const moveSelectedObjPoint = vi.fn();
const defaultMapDisplay = {
	displayCenterPoint: new Point(),
	enableMoveSelectedObjPoint: true,
	moveSelectedObjPoint,
	setDisplayCenterPoint: vi.fn(),
};

const expectBoxProps = (
	boxProps: Record<string, unknown>,
	expectedBackground: string,
) => {
	expect(boxProps.sx).toMatchObject({
		position: "absolute",
		borderRadius: "5px",
		padding: "0px",
		width: "50px",
		border: "1px solid rgba(0, 0, 0, 0.12)",
		right: { right: rightPosition },
		bottom: { bottom: bottomPosition },
		background: expectedBackground,
	});
};

const expectIconButtonProps = (
	iconProps: Record<string, unknown>,
	expectedDisabled: boolean,
) => {
	expect(iconProps).toMatchObject({
		disabled: expectedDisabled,
		color: "primary",
		sx: {
			display: "flex",
			flexDirection: "row",
			justifyContent: "center",
			margin: "0px",
			padding: "0px",
			width: "50px",
			minWidth: "50px",
			textTransform: "none",
		},
	});
};

describe("Positionボタン Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.resetAllMocks();
		resetGlobalCaptureRegistry(namespace);
	});
	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	test("Positionボタン 描画確認(ボタン有効)", () => {
		useMapDisplaySpy.mockReturnValue(defaultMapDisplay);
		const { queryByTestId } = render(
			<PositionButton bottom={bottomPosition} right={rightPosition} />,
		);

		expect(queryByTestId("box-mock")).not.toBeNull();
		const box = getFromGlobalRegistry("Box", namespace);
		const boxCaptured = box?.getCaptured() ?? [];
		expect(boxCaptured).toHaveLength(1);
		const boxProps = boxCaptured[0] as Record<string, unknown>;
		expectBoxProps(boxProps, "rgba(0, 0, 0, 0.5)");

		// IconButton の props 検証
		expect(queryByTestId("iconbutton-mock")).not.toBeNull();
		const icon = getFromGlobalRegistry("IconButton", namespace);
		const iconCaptured = icon?.getCaptured() ?? [];
		expect(iconCaptured).toHaveLength(1);
		const iconProps = iconCaptured[0] as Record<string, unknown>;
		expectIconButtonProps(iconProps, false);

		// onClick を直接呼んで map の移動関数が呼ばれることを確認
		if (typeof iconProps.onClick === "function") {
			(iconProps.onClick as () => void)();
			expect(moveSelectedObjPoint).toBeCalled();
		}

		// GpsFixedIcon の受け取った props を検証
		expect(queryByTestId("gpsfixedicon-mock")).not.toBeNull();
		const gpsIcon = getFromGlobalRegistry("GpsFixedIcon", namespace);
		const gpsCaptured = gpsIcon?.getCaptured() ?? [];
		expect(gpsCaptured).toHaveLength(1);
		const gpsProps = gpsCaptured[0] as Record<string, unknown>;
		expect(gpsProps.sx).toMatchObject({ color: "rgba(255, 255, 255, 1)" });
	});

	test("Positionボタン disabledがtrueの場合は非活性", () => {
		useMapDisplaySpy.mockReturnValue(defaultMapDisplay);
		const { queryByTestId } = render(
			<PositionButton bottom={bottomPosition} right={rightPosition} disabled />,
		);

		expect(queryByTestId("box-mock")).not.toBeNull();
		const box = getFromGlobalRegistry("Box", namespace);
		const boxCaptured = box?.getCaptured() ?? [];
		const boxProps = boxCaptured[0] as Record<string, unknown>;
		expectBoxProps(boxProps, "rgba(0, 0, 0, 0.1)");

		expect(queryByTestId("iconbutton-mock")).not.toBeNull();
		const icon = getFromGlobalRegistry("IconButton", namespace);
		const iconCaptured = icon?.getCaptured() ?? [];
		const iconProps = iconCaptured[0] as Record<string, unknown>;
		expectIconButtonProps(iconProps, true);

		expect(queryByTestId("gpsfixedicon-mock")).not.toBeNull();
		const gpsIcon = getFromGlobalRegistry("GpsFixedIcon", namespace);
		const gpsCaptured = gpsIcon?.getCaptured() ?? [];
		expect(gpsCaptured).toHaveLength(1);
		const gpsProps = gpsCaptured[0] as Record<string, unknown>;
		expect(gpsProps.sx).toBeDefined();
		expect(gpsProps.sx).toMatchObject({ color: "rgba(255, 255, 255, 0.1)" });
	});

	test("Positionボタン disabledがfalseかつenableMoveSelectedObjPointがfalseの場合は非活性", () => {
		useMapDisplaySpy.mockReturnValue({
			...defaultMapDisplay,
			enableMoveSelectedObjPoint: false,
		});
		const { queryByTestId } = render(
			<PositionButton bottom={bottomPosition} right={rightPosition} />,
		);

		expect(queryByTestId("box-mock")).not.toBeNull();
		const box = getFromGlobalRegistry("Box", namespace);
		const boxCaptured = box?.getCaptured() ?? [];
		const boxProps = boxCaptured[0] as Record<string, unknown>;
		expectBoxProps(boxProps, "rgba(0, 0, 0, 0.1)");

		expect(queryByTestId("iconbutton-mock")).not.toBeNull();
		const icon = getFromGlobalRegistry("IconButton", namespace);
		const iconCaptured = icon?.getCaptured() ?? [];
		const iconProps = iconCaptured[0] as Record<string, unknown>;
		expectIconButtonProps(iconProps, true);

		expect(queryByTestId("gpsfixedicon-mock")).not.toBeNull();
		const gpsIcon = getFromGlobalRegistry("GpsFixedIcon", namespace);
		const gpsCaptured = gpsIcon?.getCaptured() ?? [];
		expect(gpsCaptured).toHaveLength(1);
		const gpsProps = gpsCaptured[0] as Record<string, unknown>;
		expect(gpsProps.sx).toBeDefined();
		expect(gpsProps.sx).toMatchObject({ color: "rgba(255, 255, 255, 0.1)" });
	});
});
