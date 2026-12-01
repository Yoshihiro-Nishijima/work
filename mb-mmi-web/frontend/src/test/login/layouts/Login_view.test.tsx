import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as LoginErrorMesseage from "~/features/login/components/LoginErrorMesseage";
import * as useLogin from "~/features/login/hooks/useLogin";
import { Login } from "~/features/login/layouts/Login";

vi.mock("@mui/icons-material/LockOutlined", () => ({
	default: () =>
		require("react").createElement("span", {
			"data-testid": "LockOutLinedIcon",
		}),
}));
const loginErrorMesseageSpy = vi.spyOn(
	LoginErrorMesseage,
	"LoginErrorMesseage",
);
loginErrorMesseageSpy.mockReturnValue(<div>login Error Message</div>);
const useloginSpy = vi.spyOn(useLogin, "useLogin");
const doLogin = vi.fn();
useloginSpy.mockReturnValue({ doLogin, doLogout: vi.fn() });

describe("Login画面", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("loginIdとpassword入力済みで、loginId入力欄でEnterを押下した場合", async () => {
		// Arrange: 両方入力済みにする
		render(<Login />);
		const loginIdInput = screen.getByTestId(
			"loginId-input",
		) as HTMLInputElement;
		const passwordInput = screen.getByTestId(
			"password-input",
		) as HTMLInputElement;
		await userEvent.type(loginIdInput, "user1");
		await userEvent.type(passwordInput, "pass");

		// Act: loginId入力欄でEnterを押下
		loginIdInput.focus();
		await userEvent.keyboard("{Enter}");

		// Assert: ログインが実行される
		expect(doLogin).toBeCalledWith("user1", "pass");
	});

	test("loginIdとpassword入力済みで、password入力欄でEnterを押下した場合", async () => {
		// Arrange: 両方入力済みにする
		render(<Login />);
		const loginIdInput = screen.getByTestId(
			"loginId-input",
		) as HTMLInputElement;
		const passwordInput = screen.getByTestId(
			"password-input",
		) as HTMLInputElement;
		await userEvent.type(loginIdInput, "user1");
		await userEvent.type(passwordInput, "pass");

		// Act: password入力欄でEnterを押下
		passwordInput.focus();
		await userEvent.keyboard("{Enter}");

		// Assert: ログインが実行される
		expect(doLogin).toBeCalledWith("user1", "pass");
	});

	test("loginIdとpassword入力済みで、非Enterキーを押下した場合", async () => {
		// Arrange: 両方入力済みにする
		render(<Login />);
		const loginIdInput = screen.getByTestId(
			"loginId-input",
		) as HTMLInputElement;
		const passwordInput = screen.getByTestId(
			"password-input",
		) as HTMLInputElement;
		await userEvent.type(loginIdInput, "user1");
		await userEvent.type(passwordInput, "pass");

		// Act: 非Enterキー（Escape）を押下
		loginIdInput.focus();
		await userEvent.keyboard("{Escape}");

		// Assert: ログインは実行されない
		expect(doLogin).not.toBeCalled();
	});

	test("passwordが未入力でEnterを押下した場合", async () => {
		// Arrange: コンポーネントを描画し、入力要素を取得
		render(<Login />);
		const loginIdInput = screen.getByTestId(
			"loginId-input",
		) as HTMLInputElement;

		// Act: loginIdのみ入力してEnterキー押下
		const loginId = "user1";
		await userEvent.type(loginIdInput, loginId);
		await userEvent.keyboard("{Enter}");
		expect(doLogin).not.toBeCalled();
	});

	test("loginIdが未入力でEnterを押下した場合", async () => {
		// Arrange: コンポーネントを描画し、入力要素を取得
		render(<Login />);
		const passwordInput = screen.getByTestId(
			"password-input",
		) as HTMLInputElement;

		// Act: passwordのみ入力してEnterキー押下
		const password = "pass";
		await userEvent.type(passwordInput, password);
		await userEvent.keyboard("{Enter}");
		expect(doLogin).not.toBeCalled();
	});

	test("loginIdとpasswordを入力し、ログインボタンをクリックした場合", async () => {
		// Arrange: コンポーネントを描画し、入力要素を取得
		const { queryByTestId } = render(<Login />);
		const loginIdInput = screen.getByTestId(
			"loginId-input",
		) as HTMLInputElement;
		const passwordInput = screen.getByTestId(
			"password-input",
		) as HTMLInputElement;

		// Assert: ログインボタン活性前
		const defaultLoginButton = screen.getByRole("button", {
			name: "LOGIN",
		}) as HTMLButtonElement;
		expect(defaultLoginButton).not.toBeNull();
		expect(defaultLoginButton.disabled).toBeTruthy();

		expect(queryByTestId("LockOutLinedIcon")).not.toBeNull();
		const title = screen.queryByRole("heading", { name: "MB-MMI GUI" });
		expect(title).not.toBeNull();
		expect(screen.getByText("login Error Message")).not.toBeNull();

		// Act: loginId,password入力
		const loginId = "user1";
		const password = "pass";
		await userEvent.type(loginIdInput, loginId);
		await userEvent.type(passwordInput, password);

		// Assert: ログインボタン活性
		const loginButton = screen.getByRole("button", {
			name: "LOGIN",
		}) as HTMLButtonElement;
		expect(loginButton).not.toBeNull();
		expect(loginButton.disabled).toBeFalsy();

		// Act: ログインボタン押下
		await userEvent.click(loginButton);
		expect(doLogin).toBeCalledWith(loginId, password);
	});

	test("loginIdのみ入力の場合、ボタンは非活性のまま", async () => {
		// Arrange: 初期表示で loginId のみ入力
		render(<Login />);
		const loginIdInput = screen.getByTestId(
			"loginId-input",
		) as HTMLInputElement;
		const loginButton = screen.getByRole("button") as HTMLButtonElement;

		// Act: loginIdのみ入力
		await userEvent.type(loginIdInput, "user1");

		// Assert: ボタンは非活性のまま
		expect(loginButton.disabled).toBeTruthy();
	});

	test("passwordのみ入力の場合、ボタンは非活性のまま", async () => {
		// Arrange: 初期表示で password のみ入力
		render(<Login />);
		const passwordInput = screen.getByTestId(
			"password-input",
		) as HTMLInputElement;
		const loginButton = screen.getByRole("button") as HTMLButtonElement;

		// Act: passwordのみ入力
		await userEvent.type(passwordInput, "pass");

		// Assert: ボタンは非活性のまま
		expect(loginButton.disabled).toBeTruthy();
	});

	test("disabledLoginButtonがfalseかつpasswordが空になった場合", async () => {
		// Arrange: コンポーネントを描画し、両方入力してボタンを活性化
		render(<Login />);
		const loginIdInput = screen.getByTestId(
			"loginId-input",
		) as HTMLInputElement;
		const passwordInput = screen.getByTestId(
			"password-input",
		) as HTMLInputElement;
		await userEvent.type(loginIdInput, "user1");
		await userEvent.type(passwordInput, "pass");
		const loginButton = screen.getByRole("button") as HTMLButtonElement;
		expect(loginButton.disabled).toBeFalsy();

		// Act: passwordの入力をクリア
		await userEvent.clear(passwordInput);

		// Assert: ボタンが非活性に戻る
		expect(loginButton.disabled).toBeTruthy();
	});

	test("disabledLoginButtonがfalseかつloginIdが空になった場合", async () => {
		// Arrange: コンポーネントを描画し、両方入力してボタンを活性化
		render(<Login />);
		const loginIdInput = screen.getByTestId(
			"loginId-input",
		) as HTMLInputElement;
		const passwordInput = screen.getByTestId(
			"password-input",
		) as HTMLInputElement;
		await userEvent.type(loginIdInput, "user1");
		await userEvent.type(passwordInput, "pass");
		const loginButton = screen.getByRole("button") as HTMLButtonElement;
		expect(loginButton.disabled).toBeFalsy();

		// Act: loginIdの入力をクリア
		await userEvent.clear(loginIdInput);

		// Assert: ボタンが非活性に戻る
		expect(loginButton.disabled).toBeTruthy();
	});
});
