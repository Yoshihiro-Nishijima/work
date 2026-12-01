import { cleanup, render } from "@testing-library/react";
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

interface ListItemTextProps extends Record<string, unknown> {}
interface MenuItemProps extends Record<string, unknown> {}
const namespace = "LoginUserLabel_view.test";
vi.mock("@mui/material", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@mui/material")>();
	const listItemTextHandle = defineComponentCapture<ListItemTextProps>(
		"ListItemText",
		{
			testId: "listitemtext-mock",
			renderLabel: (props) => {
				const p = props as { children?: React.ReactNode };
				return p.children ?? "LIST_ITEM_TEXT";
			},
			namespace: "LoginUserLabel_view.test",
		},
	);
	const menuItemHandle = defineComponentCapture<MenuItemProps>("MenuItem", {
		testId: "menuitem-mock",
		renderLabel: (props) => {
			const p = props as { children?: React.ReactNode };
			return p.children ?? "MENU_ITEM";
		},
		namespace: "LoginUserLabel_view.test",
	});
	registerToGlobalRegistry(listItemTextHandle);
	registerToGlobalRegistry(menuItemHandle);
	return {
		...actual,
		ListItemText: listItemTextHandle.comp,
		MenuItem: menuItemHandle.comp,
	};
});

import { LoginUserLabel } from "~/features/users/components/LoginUserLabel";
import * as useLoginedUser from "~/features/users/hooks/useLoginedUser";

const useLoginedUserSpy = vi.spyOn(useLoginedUser, "useLoginedUser");

const mockLoginId = "login_0001";
const loginedUser = { loginId: mockLoginId, roles: [] };

describe("LoginUserLabel", () => {
	afterEach(() => {
		vi.clearAllMocks();
		useLoginedUserSpy.mockReset();
		cleanup();
		resetGlobalCaptureRegistry(namespace);
	});
	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	test("loginUser.loginIdが存在する場合", () => {
		useLoginedUserSpy.mockReturnValue({
			loginedUser: loginedUser,
			setLoginedUser: vi.fn(),
		});
		const { queryByTestId } = render(<LoginUserLabel />);

		const menuItem = getFromGlobalRegistry("MenuItem", namespace);
		const menuItemCaptured = menuItem?.getCaptured() ?? [];
		expect(menuItemCaptured).toHaveLength(1);
		expect(menuItemCaptured[0]).toMatchObject({
			divider: true,
			disableTouchRipple: true,
		});

		expect(queryByTestId("AccountCircleOutlinedIcon")).not.toBeNull();

		const listItemText = getFromGlobalRegistry("ListItemText", namespace);
		const listItemTextCaptured = listItemText?.getCaptured() ?? [];
		expect(listItemTextCaptured).toHaveLength(1);
		expect(listItemTextCaptured[0]).toMatchObject({
			children: mockLoginId,
		});
	});

	test("loginUser.loginIdが存在しない場合", () => {
		useLoginedUserSpy.mockReturnValue({
			loginedUser: undefined,
			setLoginedUser: vi.fn(),
		});
		const { queryByTestId } = render(<LoginUserLabel />);

		const menuItem = getFromGlobalRegistry("MenuItem", namespace);
		const menuItemCaptured = menuItem?.getCaptured() ?? [];
		expect(menuItemCaptured).toHaveLength(1);
		expect(menuItemCaptured[0]).toMatchObject({
			divider: true,
			disableTouchRipple: true,
		});

		expect(queryByTestId("AccountCircleOutlinedIcon")).not.toBeNull();

		const listItemText = getFromGlobalRegistry("ListItemText", namespace);
		const listItemTextCaptured = listItemText?.getCaptured() ?? [];
		expect(listItemTextCaptured).toHaveLength(1);
		expect(listItemTextCaptured[0]).toMatchObject({
			children: "unknown user",
		});
	});
});
