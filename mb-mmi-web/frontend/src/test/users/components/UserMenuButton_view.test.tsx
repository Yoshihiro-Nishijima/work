import { createTheme } from "@mui/material/styles";
import { cleanup, render, waitFor } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

vi.mock("@mui/icons-material/AccountCircleOutlined", () => ({
	default: () =>
		require("react").createElement("span", {
			"data-testid": "AccountCircleOutlinedIcon",
		}),
}));

interface TooltipProps extends Record<string, unknown> {}
interface IconButtonProps extends Record<string, unknown> {}
interface MenuProps extends Record<string, unknown> {}

const namespace = "UserMenuButton_view.test";
vi.mock("@mui/material", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@mui/material")>();
	const React = await import("react");

	const tooltipHandle = defineComponentCapture<TooltipProps>("Tooltip", {
		testId: "tooltip-mock",
		renderLabel: (props) => {
			const p = props as { children?: React.ReactNode };
			return p.children ?? "TOOLTIP";
		},
		namespace: "UserMenuButton_view.test",
	});
	const iconButtonHandle = defineComponentCapture<
		IconButtonProps & { forwardedRef?: React.Ref<HTMLButtonElement> }
	>("IconButton", {
		testId: "icon-button-mock",
		renderLabel: (props) => {
			const p = props as {
				children?: React.ReactNode;
				forwardedRef?: React.Ref<HTMLButtonElement>;
			};
			// ref経由のアンカー位置を検証するため安定したモック要素を渡す
			const mockButton = {
				getBoundingClientRect: () => iconButtonRectMock,
			} as HTMLButtonElement;
			if (typeof p.forwardedRef === "function") {
				p.forwardedRef(mockButton);
			} else if (p.forwardedRef && "current" in p.forwardedRef) {
				(
					p.forwardedRef as React.MutableRefObject<HTMLButtonElement | null>
				).current = mockButton;
			}
			return p.children ?? "ICONBUTTON";
		},
		namespace: "UserMenuButton_view.test",
	});
	const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
		(props, ref) =>
			iconButtonHandle.comp({
				...(props as IconButtonProps),
				forwardedRef: ref,
			}),
	);
	const menuHandle = defineComponentCapture<MenuProps>("Menu", {
		testId: "menu-mock",
		renderLabel: (props) => {
			const p = props as { children?: React.ReactNode };
			return p.children ?? "MENU";
		},
		namespace: "UserMenuButton_view.test",
	});
	registerToGlobalRegistry(tooltipHandle);
	registerToGlobalRegistry(iconButtonHandle);
	registerToGlobalRegistry(menuHandle);
	return {
		...actual,
		Tooltip: tooltipHandle.comp,
		IconButton: IconButton,
		Menu: menuHandle.comp,
	};
});
import * as About from "~/features/users/components/About";
import * as LoginUserLabel from "~/features/users/components/LoginUserLabel";
import { UserMenuButton } from "~/features/users/components/UserMenuButton";
import * as useLoginedUser from "~/features/users/hooks/useLoginedUser";

const useLoginedUserSpy = vi.spyOn(useLoginedUser, "useLoginedUser");
const mockLoginId = "login_0001";
const loginedUser = { loginId: mockLoginId, roles: [] };
const setLoginedUser = vi.fn();
const LoginUserLabelSpy = vi.spyOn(LoginUserLabel, "LoginUserLabel");
const useLoginedUserSpyDefault = {
	loginedUser,
	setLoginedUser,
};
LoginUserLabelSpy.mockReturnValue(<div>LoginUserLabel</div>);
const AboutSpy = vi.spyOn(About, "About");
AboutSpy.mockReturnValue(<div>About</div>);
const preventDefault = vi.fn();

const defaultTheme = createTheme();

// 検証用定数
const TOP = 4;
const RIGHT = 8;
const SX = { background: "red" };

const rectMockDefault = {
	bottom: 10,
	left: 12,
	right: 0,
	top: 0,
	x: 0,
	y: 0,
	width: 0,
	height: 0,
	toJSON: () => ({}) as Record<string, unknown>,
} as unknown as DOMRect;

const rectMockNoBottomLeft = {
	...rectMockDefault,
	bottom: undefined,
	left: undefined,
} as unknown as DOMRect;

let iconButtonRectMock: DOMRect = rectMockDefault;

describe("UserMenuButton 確認", () => {
	afterEach(() => {
		cleanup();
		useLoginedUserSpy.mockReset();
		vi.clearAllMocks();
		resetGlobalCaptureRegistry(namespace);
	});
	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	test("プロパティ指定なしの場合", () => {
		useLoginedUserSpy.mockReturnValue({
			...useLoginedUserSpyDefault,
		});
		iconButtonRectMock = rectMockDefault;

		const { queryByTestId } = render(<UserMenuButton />);

		const iconButton = getFromGlobalRegistry("IconButton", namespace);
		const iconButtonCaptured = iconButton?.getCaptured() ?? [];
		const iconButtonProps = iconButtonCaptured[0] as Record<string, unknown>;
		const iconButtonSx = iconButtonProps.sx as Record<string, unknown>;
		expect(iconButtonSx.top).toBe(8);
		expect(iconButtonSx.right).toBe(10);
		expect(iconButtonSx.color).toBe(defaultTheme.palette.primary.contrastText);
		expect(iconButtonSx.background).toBeUndefined();

		expect(queryByTestId("AccountCircleOutlinedIcon")).not.toBeNull();

		const menu = getFromGlobalRegistry("Menu", namespace);
		const menuCaptured = menu?.getCaptured() ?? [];
		const menuProps = menuCaptured[0] as Record<string, unknown>;
		const slotProps = menuProps.slotProps as {
			root?: {
				onContextMenu?: (event: { preventDefault: () => void }) => void;
			};
		};
		expect(menuProps.open).toBe(false);
		expect(menuProps.anchorReference).toBe("anchorPosition");
		// anchorPositionプロパティはrefをもとに計算されるため、他ケースでまとめて検証する
		slotProps.root?.onContextMenu?.({ preventDefault });
		expect(preventDefault).toBeCalled();
	});

	test("プロパティ指定ありの場合", () => {
		useLoginedUserSpy.mockReturnValue({
			...useLoginedUserSpyDefault,
		});
		iconButtonRectMock = rectMockDefault;

		const { queryByTestId } = render(
			<UserMenuButton top={TOP} right={RIGHT} sx={SX} />,
		);

		const iconButton = getFromGlobalRegistry("IconButton", namespace);
		const iconButtonCaptured = iconButton?.getCaptured() ?? [];
		const iconButtonProps = iconButtonCaptured[0] as Record<string, unknown>;
		const iconButtonSx = iconButtonProps.sx as Record<string, unknown>;
		expect(iconButtonSx.top).toBe(TOP);
		expect(iconButtonSx.right).toBe(RIGHT);
		expect(iconButtonSx.color).toBe(defaultTheme.palette.primary.contrastText);
		expect(iconButtonSx.background).toBe("red");

		expect(queryByTestId("AccountCircleOutlinedIcon")).not.toBeNull();
	});

	test("loginIdが存在しない場合", () => {
		useLoginedUserSpy.mockReturnValue({
			...useLoginedUserSpyDefault,
			loginedUser: undefined,
		});
		iconButtonRectMock = rectMockDefault;

		render(<UserMenuButton />);

		const tooltip = getFromGlobalRegistry("Tooltip", namespace);
		const tooltipCaptured = tooltip?.getCaptured() ?? [];
		expect(tooltipCaptured).toHaveLength(1);
		expect(tooltipCaptured[0]).toMatchObject({
			title: "unknown user",
		});
	});

	test("loginIdが存在する場合", () => {
		useLoginedUserSpy.mockReturnValue({
			...useLoginedUserSpyDefault,
			loginedUser: loginedUser,
		});
		iconButtonRectMock = rectMockDefault;

		render(<UserMenuButton />);

		const tooltip = getFromGlobalRegistry("Tooltip", namespace);
		const tooltipCaptured = tooltip?.getCaptured() ?? [];
		expect(tooltipCaptured).toHaveLength(1);
		expect(tooltipCaptured[0]).toMatchObject({
			title: mockLoginId,
		});
	});

	test("refBoundのbottom/leftが存在する場合", async () => {
		useLoginedUserSpy.mockReturnValue({
			...useLoginedUserSpyDefault,
			loginedUser: loginedUser,
		});
		iconButtonRectMock = rectMockDefault;

		render(<UserMenuButton />);

		const iconButton = getFromGlobalRegistry("IconButton", namespace);
		const iconButtonCaptured = iconButton?.getCaptured() ?? [];
		const iconButtonProps = iconButtonCaptured[0] as Record<string, unknown>;
		const onClick = iconButtonProps.onClick as () => void;
		onClick();

		await waitFor(() => {
			const menu = getFromGlobalRegistry("Menu", namespace);
			const menuCaptured = menu?.getCaptured() ?? [];
			const menuProps = menuCaptured[menuCaptured.length - 1] as Record<
				string,
				unknown
			>;
			expect(menuProps.open).toBe(true);
			expect(menuProps.anchorPosition).toEqual({
				top: rectMockDefault.bottom,
				left: rectMockDefault.left,
			});
		});
	});

	test("refBoundのbottom/leftが存在しない場合", async () => {
		useLoginedUserSpy.mockReturnValue({
			...useLoginedUserSpyDefault,
			loginedUser: loginedUser,
		});
		iconButtonRectMock = rectMockNoBottomLeft;

		render(<UserMenuButton />);

		const iconButton = getFromGlobalRegistry("IconButton", namespace);
		const iconButtonCaptured = iconButton?.getCaptured() ?? [];
		const iconButtonProps = iconButtonCaptured[0] as Record<string, unknown>;
		const onClick = iconButtonProps.onClick as () => void;
		onClick();

		await waitFor(() => {
			const menu = getFromGlobalRegistry("Menu", namespace);
			const menuCaptured = menu?.getCaptured() ?? [];
			const menuProps = menuCaptured[menuCaptured.length - 1] as Record<
				string,
				unknown
			>;
			expect(menuProps.open).toBe(true);
			expect(menuProps.anchorPosition).toEqual({
				top: 0,
				left: 0,
			});
		});
	});

	test("handleClickUserMenuを動作させた場合", async () => {
		// Arrange
		useLoginedUserSpy.mockReturnValue({
			...useLoginedUserSpyDefault,
		});
		iconButtonRectMock = rectMockDefault;

		// Act
		render(<UserMenuButton />);

		// Act: IconButtonのonClickを呼び出してメニューを開く
		const iconButton = getFromGlobalRegistry("IconButton", namespace);
		const iconButtonCaptured = iconButton?.getCaptured() ?? [];
		const iconButtonProps = iconButtonCaptured[0] as Record<string, unknown>;
		const onClick = iconButtonProps.onClick as () => void;
		onClick();

		// Assert: Menuのpropsを検証
		await waitFor(() => {
			const menu = getFromGlobalRegistry("Menu", namespace);
			const menuCaptured = menu?.getCaptured() ?? [];
			const menuProps = menuCaptured[1] as Record<string, unknown>;
			const slotProps = menuProps.slotProps as {
				root?: {
					onContextMenu?: (event: { preventDefault: () => void }) => void;
				};
			};
			expect(menuProps.open).toBe(true);
			expect(menuProps.anchorReference).toBe("anchorPosition");
			expect(menuProps.anchorPosition).toEqual({
				top: rectMockDefault.bottom,
				left: rectMockDefault.left,
			});
			slotProps.root?.onContextMenu?.({ preventDefault });
			expect(preventDefault).toBeCalled();
		});

		// Assert: LoginUserLabel と About が呼ばれていることを検証
		expect(LoginUserLabelSpy).toBeCalled();
		// Act: About に渡された setIsMenuOpen を呼び出して Menu が閉じることを検証
		const aboutCall = AboutSpy.mock.calls[0];
		const aboutProps = aboutCall[0] as { setIsMenuOpen: (v: boolean) => void };

		aboutProps.setIsMenuOpen(false);

		await waitFor(() => {
			const menu = getFromGlobalRegistry("Menu", namespace);
			const menuCaptured = menu?.getCaptured() ?? [];
			const lastMenuProps = menuCaptured[2] as Record<string, unknown>;
			expect(lastMenuProps.open).toBe(false);
		});
	});

	test("handleCloseUserMenuを動作させた場合", async () => {
		useLoginedUserSpy.mockReturnValue({
			...useLoginedUserSpyDefault,
		});
		iconButtonRectMock = rectMockDefault;

		render(<UserMenuButton />);

		const iconButton = getFromGlobalRegistry("IconButton", namespace);
		const iconButtonCaptured = iconButton?.getCaptured() ?? [];
		const iconButtonProps = iconButtonCaptured[0] as Record<string, unknown>;
		const onClick = iconButtonProps.onClick as () => void;
		onClick();

		const menu = getFromGlobalRegistry("Menu", namespace);
		const menuCaptured = menu?.getCaptured() ?? [];
		const menuProps = menuCaptured[0] as Record<string, unknown>;
		const onClose = menuProps.onClose as () => void;
		onClose();

		await waitFor(() => {
			const lastMenuCaptured = menu?.getCaptured() ?? [];
			const lastMenuProps = lastMenuCaptured[
				lastMenuCaptured.length - 1
			] as Record<string, unknown>;
			expect(lastMenuProps.open).toBe(false);
		});
	});
});
