import { createTheme } from "@mui/material/styles";
import { cleanup, render } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

vi.mock("@mui/icons-material/LogoutOutlined", () => ({
	default: () =>
		require("react").createElement("span", {
			"data-testid": "LogoutOutlinedIcon",
		}),
}));

interface TooltipProps extends Record<string, unknown> {}
interface IconButtonProps extends Record<string, unknown> {}
interface TypographyProps extends Record<string, unknown> {}

const namespace = "LogoutButton_view.test";
vi.mock("@mui/material", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@mui/material")>();

	const tooltipHandle = defineComponentCapture<TooltipProps>("Tooltip", {
		testId: "tooltip-mock",
		renderLabel: (props) => {
			// children を持つ場合はそれをレンダリング
			const p = props as { children?: React.ReactNode };
			return p.children ?? "TOOLTIP";
		},
		namespace: "LogoutButton_view.test",
	});
	const iconButtonHandle = defineComponentCapture<IconButtonProps>(
		"IconButton",
		{
			testId: "icon-button-mock",
			renderLabel: (props) => {
				// children を持つ場合はそれをレンダリング
				const p = props as { children?: React.ReactNode };
				return p.children ?? "ICONBUTTON";
			},
			namespace: "LogoutButton_view.test",
		},
	);
	const typographyHandle = defineComponentCapture<TypographyProps>(
		"Typography",
		{
			testId: "typography-mock",
			renderLabel: (props) => {
				// children を持つ場合はそれをレンダリング
				const p = props as { children?: React.ReactNode };
				return p.children ?? "TYPOGRAPHY";
			},
			namespace: "LogoutButton_view.test",
		},
	);
	registerToGlobalRegistry(tooltipHandle);
	registerToGlobalRegistry(iconButtonHandle);
	registerToGlobalRegistry(typographyHandle);
	return {
		...actual,
		Tooltip: tooltipHandle.comp,
		IconButton: iconButtonHandle.comp,
		Typography: typographyHandle.comp,
	};
});

import * as useLogin from "~/features/login/hooks/useLogin";
import { LogoutButton } from "~/features/users/components/LogoutButton";

const useLoginSpy = vi.spyOn(useLogin, "useLogin");
const doLogoutFn = vi.fn();
useLoginSpy.mockReturnValue({ doLogin: vi.fn(), doLogout: doLogoutFn });

const defaultTheme = createTheme();

// 検証用定数
const TOP = 4;
const RIGHT = 8;
const SX = { background: "red" };

describe("LogoutButton 確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		resetGlobalCaptureRegistry(namespace);
	});
	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	test("プロパティ指定なしの場合", () => {
		const { queryByTestId } = render(<LogoutButton />);

		const tooltip = getFromGlobalRegistry("Tooltip", namespace);
		const tooltipCaptured = tooltip?.getCaptured() ?? [];
		expect(tooltipCaptured).toHaveLength(1);
		expect(tooltipCaptured[0]).toMatchObject({
			title: "logout",
		});

		const iconButton = getFromGlobalRegistry("IconButton", namespace);
		const iconButtonCaptured = iconButton?.getCaptured() ?? [];
		expect(iconButtonCaptured).toHaveLength(1);
		const iconButtonProps = iconButtonCaptured[0] as Record<string, unknown>;
		const iconButtonSx = iconButtonProps.sx as Record<string, unknown>;
		expect(iconButtonSx.top).toBe(8);
		expect(iconButtonSx.right).toBe(40);
		expect(iconButtonSx.color).toBe(defaultTheme.palette.primary.contrastText);
		expect(iconButtonSx.background).toBeUndefined();

		expect(queryByTestId("LogoutOutlinedIcon")).not.toBeNull();

		const typography = getFromGlobalRegistry("Typography", namespace);
		const typographyCaptured = typography?.getCaptured() ?? [];
		expect(typographyCaptured).toHaveLength(1);
		expect(typographyCaptured[0]).toMatchObject({
			children: "Logout",
		});
	});

	test("プロパティ指定ありの場合", () => {
		const { queryByTestId } = render(
			<LogoutButton top={TOP} right={RIGHT} sx={SX} />,
		);

		const tooltip = getFromGlobalRegistry("Tooltip", namespace);
		const tooltipCaptured = tooltip?.getCaptured() ?? [];
		expect(tooltipCaptured).toHaveLength(1);
		expect(tooltipCaptured[0]).toMatchObject({
			title: "logout",
		});

		const iconButton = getFromGlobalRegistry("IconButton", namespace);
		const iconButtonCaptured = iconButton?.getCaptured() ?? [];
		expect(iconButtonCaptured).toHaveLength(1);
		const iconButtonProps = iconButtonCaptured[0] as Record<string, unknown>;
		const iconButtonSx = iconButtonProps.sx as Record<string, unknown>;
		expect(iconButtonSx.top).toBe(TOP);
		expect(iconButtonSx.right).toBe(RIGHT);
		expect(iconButtonSx.color).toBe(defaultTheme.palette.primary.contrastText);
		expect(iconButtonSx.background).toBe("red");

		expect(queryByTestId("LogoutOutlinedIcon")).not.toBeNull();

		const typography = getFromGlobalRegistry("Typography", namespace);
		const typographyCaptured = typography?.getCaptured() ?? [];
		expect(typographyCaptured).toHaveLength(1);
		expect(typographyCaptured[0]).toMatchObject({
			children: "Logout",
		});
	});

	test("ログアウトクリック確認", () => {
		render(<LogoutButton />);

		const iconButton = getFromGlobalRegistry("IconButton", namespace);
		const iconButtonCaptured = iconButton?.getCaptured() ?? [];
		expect(iconButtonCaptured).toHaveLength(1);
		const iconButtonProps = iconButtonCaptured[0] as Record<string, unknown>;
		const onClick = iconButtonProps.onClick as () => void;
		expect(onClick).toBeDefined();
		onClick();

		expect(doLogoutFn).toBeCalled();
	});
});
