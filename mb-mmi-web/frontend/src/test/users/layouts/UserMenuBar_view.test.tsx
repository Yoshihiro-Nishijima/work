import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as LogoutButton from "~/features/users/components/LogoutButton";
import * as UserMenuButton from "~/features/users/components/UserMenuButton";
import { UserMenuBar } from "~/features/users/layouts/UserMenuBar";

const LogoutButtonSpy = vi.spyOn(LogoutButton, "LogoutButton");
LogoutButtonSpy.mockReturnValue(<div>LogoutButton</div>);
const userMenuButtonSpy = vi.spyOn(UserMenuButton, "UserMenuButton");
userMenuButtonSpy.mockReturnValue(<div>UserMenuButton</div>);

// 検証用定数
const TOP = 4;
const RIGHT = 8;
const LOGOUT_OFFSET_RIGHT = 20;
const SX = { color: "red" };

describe("UserMenuBar Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	test("プロパティ指定なしの場合", async () => {
		render(<UserMenuBar />);

		expect(LogoutButtonSpy).toBeCalledWith({ top: 8, right: 10 + 30, sx: {} }, {});
		expect(userMenuButtonSpy).toBeCalledWith({ top: 8, right: 10, sx: {} }, {});
	});
	test("プロパティ指定ありの場合", async () => {
		render(
			<UserMenuBar
				top={TOP}
				right={RIGHT}
				logoutOffsetRight={LOGOUT_OFFSET_RIGHT}
				sx={SX}
			/>,
		);

		expect(LogoutButtonSpy).toBeCalledWith(
			{ top: TOP, right: RIGHT + LOGOUT_OFFSET_RIGHT, sx: SX },
			{},
		);
		expect(userMenuButtonSpy).toBeCalledWith(
			{ top: TOP, right: RIGHT, sx: SX },
			{},
		);
	});
});
