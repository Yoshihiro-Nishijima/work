import { cleanup, render } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

interface IconButtonProps extends Record<string, unknown> {}
interface BoxProps extends Record<string, unknown> {}
interface TypographyProps extends Record<string, unknown> {}

const namespace = "TitleBarWithCloseButton_view.test";

vi.mock("@mui/material", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@mui/material")>();

	const iconButtonHandle = defineComponentCapture<IconButtonProps>(
		"IconButton",
		{
			testId: "iconbutton-mock",
			renderLabel: (props) => {
				const p = props as { children?: React.ReactNode };
				return p.children ?? "ICONBUTTON";
			},
			namespace: "TitleBarWithCloseButton_view.test",
		},
	);
	const typographyHandle = defineComponentCapture<TypographyProps>(
		"Typography",
		{
			testId: "typography-mock",
			renderLabel: (props) => {
				const p = props as { children?: React.ReactNode };
				return p.children ?? "TYPOGRAPHY";
			},
			namespace: "TitleBarWithCloseButton_view.test",
		},
	);
	registerToGlobalRegistry(iconButtonHandle);
	registerToGlobalRegistry(typographyHandle);
	return {
		...actual,
		IconButton: iconButtonHandle.comp,
		Typography: typographyHandle.comp,
	};
});

vi.mock("@mui/icons-material/Close", () => ({
	default: () =>
		require("react").createElement("span", {
			"data-testid": "CloseIcon",
		}),
}));

vi.mock("@mui/system", () => {
	const handle = defineComponentCapture<BoxProps>("Box", {
		testId: "box-mock",
		renderLabel: (props) => {
			const p = props as { children?: React.ReactNode };
			return p.children ?? "BOX";
		},
		namespace: "TitleBarWithCloseButton_view.test",
	});
	registerToGlobalRegistry(handle);
	return { Box: handle.comp };
});

import { TitleBarWithCloseButton } from "~/features/integrated-viewer-sfov-view/components/TitleBarWithCloseButton";

describe("TitleBarWithCloseButton Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		resetGlobalCaptureRegistry(namespace);
	});
	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	test("必須パラメータのみ設定した場合の描画確認", () => {
		const mockOnClickEvent = vi.fn();

		const { queryByTestId } = render(
			<TitleBarWithCloseButton title="Test" onClickEvent={mockOnClickEvent} />,
		);

		expect(queryByTestId("box-mock")).toBeTruthy();
		expect(queryByTestId("typography-mock")).toBeTruthy();
		expect(queryByTestId("iconbutton-mock")).toBeTruthy();
		expect(queryByTestId("CloseIcon")).not.toBeNull();

		const box = getFromGlobalRegistry("Box", namespace);
		const boxCaptured = box?.getCaptured() ?? [];
		expect(boxCaptured).toHaveLength(1);
		const boxProps = boxCaptured[0] as Record<string, unknown>;
		expect(boxProps.sx).toMatchObject({
			width: "100%",
			height: 30,
			color: "white",
			backgroundColor: "primary.main",
			borderTopStyle: "solid",
			borderTopColor: "primary.dark",
			display: "flex",
			flexDirection: "row",
			justify: "center",
		});

		const typography = getFromGlobalRegistry("Typography", namespace);
		const typographyCaptured = typography?.getCaptured() ?? [];
		expect(typographyCaptured).toHaveLength(1);
		expect(typographyCaptured[0]).toMatchObject({
			align: "left",
			marginLeft: 1,
			flexGrow: 1,
			children: "Test",
		});

		const iconButton = getFromGlobalRegistry("IconButton", namespace);
		const iconButtonCaptured = iconButton?.getCaptured() ?? [];
		expect(iconButtonCaptured).toHaveLength(1);
		const iconButtonProps = iconButtonCaptured[0] as Record<string, unknown>;
		expect(iconButtonProps.size).toBe("small");
		expect(iconButtonProps.onClick).toBe(mockOnClickEvent);
	});

	test("全パラメータ設定した場合の描画確認", () => {
		const mockOnClickEvent = vi.fn();

		const { queryByTestId } = render(
			<TitleBarWithCloseButton
				title="Test"
				sx={{ backgroundColor: "#ff0000" }}
				onClickEvent={mockOnClickEvent}
			/>,
		);

		expect(queryByTestId("box-mock")).toBeTruthy();
		expect(queryByTestId("typography-mock")).toBeTruthy();
		expect(queryByTestId("iconbutton-mock")).toBeTruthy();
		expect(queryByTestId("CloseIcon")).not.toBeNull();

		const box = getFromGlobalRegistry("Box", namespace);
		const boxCaptured = box?.getCaptured() ?? [];
		expect(boxCaptured).toHaveLength(1);
		const boxProps = boxCaptured[0] as Record<string, unknown>;
		expect(boxProps.sx).toMatchObject({
			width: "100%",
			height: 30,
			color: "white",
			backgroundColor: "#ff0000",
			borderTopStyle: "solid",
			borderTopColor: "primary.dark",
			display: "flex",
			flexDirection: "row",
			justify: "center",
		});

		const typography = getFromGlobalRegistry("Typography", namespace);
		const typographyCaptured = typography?.getCaptured() ?? [];
		expect(typographyCaptured).toHaveLength(1);
		expect(typographyCaptured[0]).toMatchObject({
			align: "left",
			marginLeft: 1,
			flexGrow: 1,
			children: "Test",
		});

		const iconButton = getFromGlobalRegistry("IconButton", namespace);
		const iconButtonCaptured = iconButton?.getCaptured() ?? [];
		expect(iconButtonCaptured).toHaveLength(1);
		const iconButtonProps = iconButtonCaptured[0] as Record<string, unknown>;
		expect(iconButtonProps.size).toBe("small");
		expect(iconButtonProps.onClick).toBe(mockOnClickEvent);
	});
});
