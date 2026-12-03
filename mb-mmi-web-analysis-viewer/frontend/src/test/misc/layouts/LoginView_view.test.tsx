import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as Login from "~/features/login/layouts/Login";
import LoginView from "~/features/misc/layouts/LoginView";

const LoginSpy = vi.spyOn(Login, "Login");
LoginSpy.mockReturnValue(<div>Login</div>);

describe("LoginView Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("初期表示", () => {
		const { queryByText } = render(<LoginView />);

		expect(queryByText("Login")).not.toBeNull();
	});
});
