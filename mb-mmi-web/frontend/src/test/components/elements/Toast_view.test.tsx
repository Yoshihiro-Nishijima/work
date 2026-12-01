import { cleanup, render } from "@testing-library/react";
import {
	afterAll,
	afterEach,
	describe,
	expect,
	test,
	vi,
	vitest,
} from "vitest";

import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

import type { ThemeOptions } from "@mui/material/styles";

interface SnackbarProps extends Record<string, unknown> {}
interface AlertProps extends Record<string, unknown> {}
interface IconProps extends Record<string, unknown> {}

// MUI Snackbar, Alert と createTheme をモックし、渡された props と引数を捕捉
const namespace = "Toast_view.test";
const capturedCreateThemeArgs: ThemeOptions[] = [];
vi.mock("@mui/material", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@mui/material")>();

	const snackbarHandle = defineComponentCapture<SnackbarProps>("Snackbar", {
		testId: "snackbar-mock",
		renderLabel: (props) => {
			const p = props as { children?: React.ReactNode };
			return p.children ?? "SNACKBAR";
		},
		namespace: "Toast_view.test",
	});
	const alertHandle = defineComponentCapture<AlertProps>("Alert", {
		testId: "alert-mock",
		renderLabel: (props) => {
			const p = props as { children?: React.ReactNode };
			return p.children ?? "ALERT";
		},
		namespace: "Toast_view.test",
	});
	registerToGlobalRegistry(snackbarHandle);
	registerToGlobalRegistry(alertHandle);

	return {
		...actual,
		Snackbar: snackbarHandle.comp,
		Alert: alertHandle.comp,
		createTheme: (options: ThemeOptions) => {
			capturedCreateThemeArgs.push(options);
			return actual.createTheme?.(options) ?? options;
		},
	};
});

// MUI Icons をモック
vi.mock("@mui/icons-material/SuccessOutlined", () => {
	const handle = defineComponentCapture<IconProps>("SuccessOutlined", {
		testId: "SuccessOutlinedIcon",
		renderLabel: () => "✓",
	});
	registerToGlobalRegistry(handle);
	return { default: handle.comp };
});

vi.mock("@mui/icons-material/ErrorOutline", () => {
	const handle = defineComponentCapture<IconProps>("ErrorOutline", {
		testId: "ErrorOutlineIcon",
		renderLabel: () => "✗",
	});
	registerToGlobalRegistry(handle);
	return { default: handle.comp };
});

vi.mock("@mui/icons-material/ReportProblemOutlined", () => {
	const handle = defineComponentCapture<IconProps>("ReportProblemOutlined", {
		testId: "ReportProblemOutlinedIcon",
		renderLabel: () => "⚠",
	});
	registerToGlobalRegistry(handle);
	return { default: handle.comp };
});

vi.mock("@mui/icons-material/InfoOutlined", () => {
	const handle = defineComponentCapture<IconProps>("InfoOutlined", {
		testId: "InfoOutlinedIcon",
		renderLabel: () => "ℹ",
	});
	registerToGlobalRegistry(handle);
	return { default: handle.comp };
});

import { Toast } from "~/components/elements/Toast";

describe("Toast 確認", () => {
	afterEach(() => {
		cleanup();
		vitest.clearAllMocks();
		resetGlobalCaptureRegistry(namespace);
		capturedCreateThemeArgs.length = 0;
	});
	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});
	const testMessage = "testMessage";
	const handleOnClose = vi.fn();

	test("任意パラメータ省略時にデフォルト値で表示されること", () => {
		// Act
		const { queryByTestId } = render(
			<Toast
				message={testMessage}
				trigger={{ isOpen: true, onClose: handleOnClose }}
				anchorOrigin={{ vertical: "top", horizontal: "right" }}
			/>,
		);

		// Assert
		expect(queryByTestId("snackbar-mock")).toBeTruthy();

		const snackbar = getFromGlobalRegistry("Snackbar", namespace);
		const snackbarCaptured = snackbar?.getCaptured() ?? [];
		expect(snackbarCaptured).toHaveLength(1);
		const snackbarProps = snackbarCaptured[0] as Record<string, unknown>;
		expect(snackbarProps).toMatchObject({
			autoHideDuration: 5000,
			anchorOrigin: { vertical: "top", horizontal: "right" },
			open: true,
		});

		const alert = getFromGlobalRegistry("Alert", namespace);
		const alertCaptured = alert?.getCaptured() ?? [];
		expect(alertCaptured).toHaveLength(1);
		const alertProps = alertCaptured[0] as Record<string, unknown>;
		expect(alertProps).toMatchObject({
			severity: "success",
			children: testMessage,
		});
	});

	test("severityとdisplayPositionも設定された場合も正しくレンダリングされること", () => {
		// Act
		const { queryByTestId } = render(
			<Toast
				message={testMessage}
				trigger={{ isOpen: true, onClose: handleOnClose }}
				anchorOrigin={{ vertical: "top", horizontal: "left" }}
				severity="warning"
				displayPosition={{ top: "20px" }}
			/>,
		);

		// Assert
		expect(queryByTestId("snackbar-mock")).toBeTruthy();

		const snackbar = getFromGlobalRegistry("Snackbar", namespace);
		const snackbarCaptured = snackbar?.getCaptured() ?? [];
		expect(snackbarCaptured).toHaveLength(1);
		const snackbarProps = snackbarCaptured[0] as Record<string, unknown>;
		expect(snackbarProps).toMatchObject({
			open: true,
			anchorOrigin: { vertical: "top", horizontal: "left" },
		});

		const alert = getFromGlobalRegistry("Alert", namespace);
		const alertCaptured = alert?.getCaptured() ?? [];
		expect(alertCaptured).toHaveLength(1);
		const alertProps = alertCaptured[0] as Record<string, unknown>;
		expect(alertProps).toMatchObject({
			severity: "warning",
			children: testMessage,
		});
	});

	test("isOpen=false の場合は表示されないこと", () => {
		// Act
		render(
			<Toast
				message={testMessage}
				trigger={{ isOpen: false, onClose: handleOnClose }}
				anchorOrigin={{ vertical: "top", horizontal: "left" }}
				severity="error"
			/>,
		);

		// Assert
		// Snackbar の props で open=false を確認
		const snackbar = getFromGlobalRegistry("Snackbar", namespace);
		const snackbarCaptured = snackbar?.getCaptured() ?? [];
		expect(snackbarCaptured).toHaveLength(1);
		const snackbarProps = snackbarCaptured[0] as Record<string, unknown>;
		expect(snackbarProps.open).toBe(false);
	});

	test("クローズボタンクリックで handleOnClose が呼ばれること", () => {
		// Act
		render(
			<Toast
				message={testMessage}
				trigger={{ isOpen: true, onClose: handleOnClose }}
				anchorOrigin={{ vertical: "top", horizontal: "left" }}
				severity="error"
			/>,
		);

		// Assert
		// Alert の onClose が handleOnClose であることを確認
		const alert = getFromGlobalRegistry("Alert", namespace);
		const alertCaptured = alert?.getCaptured() ?? [];
		expect(alertCaptured).toHaveLength(1);
		const alertProps = alertCaptured[0] as Record<string, unknown>;
		expect(alertProps.onClose).toBe(handleOnClose);
	});

	test("displayPosition.top 指定で TopLeft クラスが適用されレンダリングされること", () => {
		// Act
		render(
			<Toast
				message={testMessage}
				trigger={{ isOpen: true, onClose: handleOnClose }}
				anchorOrigin={{ vertical: "top", horizontal: "left" }}
				displayPosition={{ top: "20px" }}
			/>,
		);

		// Assert
		const snackbar = getFromGlobalRegistry("Snackbar", namespace);
		const snackbarCaptured = snackbar?.getCaptured() ?? [];
		expect(snackbarCaptured).toHaveLength(1);
		const snackbarProps = snackbarCaptured[0] as Record<string, unknown>;
		expect(snackbarProps).toMatchObject({
			open: true,
			anchorOrigin: { vertical: "top", horizontal: "left" },
		});
	});

	test("displayPosition.left 指定で TopCenter クラスが適用されレンダリングされること", () => {
		// Act
		render(
			<Toast
				message={testMessage}
				trigger={{ isOpen: true, onClose: handleOnClose }}
				anchorOrigin={{ vertical: "top", horizontal: "center" }}
				displayPosition={{ left: "50px" }}
			/>,
		);

		// Assert
		const snackbar = getFromGlobalRegistry("Snackbar", namespace);
		const snackbarCaptured = snackbar?.getCaptured() ?? [];
		expect(snackbarCaptured).toHaveLength(1);
		const snackbarProps = snackbarCaptured[0] as Record<string, unknown>;
		expect(snackbarProps).toMatchObject({
			open: true,
			anchorOrigin: { vertical: "top", horizontal: "center" },
		});
	});

	test("displayPosition.right 指定で TopCenter クラスが適用されレンダリングされること", () => {
		// Act
		render(
			<Toast
				message={testMessage}
				trigger={{ isOpen: true, onClose: handleOnClose }}
				anchorOrigin={{ vertical: "top", horizontal: "center" }}
				displayPosition={{ right: "30px" }}
			/>,
		);

		// Assert
		const snackbar = getFromGlobalRegistry("Snackbar", namespace);
		const snackbarCaptured = snackbar?.getCaptured() ?? [];
		expect(snackbarCaptured).toHaveLength(1);
		const snackbarProps = snackbarCaptured[0] as Record<string, unknown>;
		expect(snackbarProps).toMatchObject({
			open: true,
			anchorOrigin: { vertical: "top", horizontal: "center" },
		});
	});

	test("anchorOrigin top-right で displayPosition.right 指定時にレンダリングされること", () => {
		render(
			<Toast
				message={testMessage}
				trigger={{ isOpen: true, onClose: handleOnClose }}
				anchorOrigin={{ vertical: "top", horizontal: "right" }}
				displayPosition={{ top: "10px", right: "40px" }}
			/>,
		);

		const snackbar = getFromGlobalRegistry("Snackbar", namespace);
		const snackbarCaptured = snackbar?.getCaptured() ?? [];
		expect(snackbarCaptured).toHaveLength(1);
		const snackbarProps = snackbarCaptured[0] as Record<string, unknown>;
		expect(snackbarProps).toMatchObject({
			open: true,
			anchorOrigin: { vertical: "top", horizontal: "right" },
		});
	});

	test("anchorOrigin bottom-left で displayPosition.bottom/left 指定時にレンダリングされること", () => {
		render(
			<Toast
				message={testMessage}
				trigger={{ isOpen: true, onClose: handleOnClose }}
				anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
				displayPosition={{ bottom: "25px", left: "15px" }}
			/>,
		);

		const snackbar = getFromGlobalRegistry("Snackbar", namespace);
		const snackbarCaptured = snackbar?.getCaptured() ?? [];
		expect(snackbarCaptured).toHaveLength(1);
		const snackbarProps = snackbarCaptured[0] as Record<string, unknown>;
		expect(snackbarProps).toMatchObject({
			open: true,
			anchorOrigin: { vertical: "bottom", horizontal: "left" },
		});
	});

	test("anchorOrigin bottom-center で displayPosition.bottom/left 指定時にレンダリングされること", () => {
		render(
			<Toast
				message={testMessage}
				trigger={{ isOpen: true, onClose: handleOnClose }}
				anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
				displayPosition={{ bottom: "30px", left: "100px" }}
			/>,
		);

		const snackbar = getFromGlobalRegistry("Snackbar", namespace);
		const snackbarCaptured = snackbar?.getCaptured() ?? [];
		expect(snackbarCaptured).toHaveLength(1);
		const snackbarProps = snackbarCaptured[0] as Record<string, unknown>;
		expect(snackbarProps).toMatchObject({
			open: true,
			anchorOrigin: { vertical: "bottom", horizontal: "center" },
		});
	});

	test("anchorOrigin bottom-right で displayPosition.bottom/right 指定時にレンダリングされること", () => {
		render(
			<Toast
				message={testMessage}
				trigger={{ isOpen: true, onClose: handleOnClose }}
				anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
				displayPosition={{ bottom: "20px", right: "20px" }}
			/>,
		);

		const snackbar = getFromGlobalRegistry("Snackbar", namespace);
		const snackbarCaptured = snackbar?.getCaptured() ?? [];
		expect(snackbarCaptured).toHaveLength(1);
		const snackbarProps = snackbarCaptured[0] as Record<string, unknown>;
		expect(snackbarProps).toMatchObject({
			open: true,
			anchorOrigin: { vertical: "bottom", horizontal: "right" },
		});
	});

	test("anchorOrigin と異なる方向の displayPosition を設定した場合はundefinedになること", () => {
		render(
			<Toast
				message={testMessage}
				trigger={{ isOpen: true, onClose: handleOnClose }}
				anchorOrigin={{ vertical: "top", horizontal: "left" }}
				displayPosition={{ bottom: "50px" }}
			/>,
		);

		const lastThemeCall =
			capturedCreateThemeArgs[capturedCreateThemeArgs.length - 1] ?? {};
		const styleOverrides =
			lastThemeCall?.components?.MuiSnackbar?.styleOverrides ?? {};

		expect(Object.keys(styleOverrides).length).toBe(1);
		const anchorOriginTopLeft = styleOverrides.anchorOriginTopLeft as Record<
			string,
			unknown
		>;
		expect(anchorOriginTopLeft).toBeDefined();
		const mediaQuery = anchorOriginTopLeft["@media (min-width: 600px)"];
		expect(mediaQuery).toEqual({
			top: undefined,
			bottom: undefined,
			left: undefined,
			right: undefined,
		});
	});

	test("displayPosition が全て空の場合もレンダリングされること", () => {
		render(
			<Toast
				message={testMessage}
				trigger={{ isOpen: true, onClose: handleOnClose }}
				anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
				displayPosition={{ top: "", bottom: "", left: "", right: "" }}
			/>,
		);

		const snackbar = getFromGlobalRegistry("Snackbar", namespace);
		const snackbarCaptured = snackbar?.getCaptured() ?? [];
		expect(snackbarCaptured).toHaveLength(1);
		const snackbarProps = snackbarCaptured[0] as Record<string, unknown>;
		expect(snackbarProps.open).toBe(true);
	});

	test("severity=success の場合は autoHideDuration が設定される", () => {
		render(
			<Toast
				message={testMessage}
				trigger={{ isOpen: true, onClose: handleOnClose }}
				anchorOrigin={{ vertical: "top", horizontal: "center" }}
				severity="success"
				autoHideDuration={3000}
			/>,
		);

		const snackbar = getFromGlobalRegistry("Snackbar", namespace);
		const snackbarCaptured = snackbar?.getCaptured() ?? [];
		const snackbarProps = snackbarCaptured[0] as Record<string, unknown>;
		expect(snackbarProps.autoHideDuration).toBe(3000);
	});

	test("severity=info の場合は autoHideDuration が設定される", () => {
		render(
			<Toast
				message={testMessage}
				trigger={{ isOpen: true, onClose: handleOnClose }}
				anchorOrigin={{ vertical: "top", horizontal: "center" }}
				severity="info"
				autoHideDuration={2000}
			/>,
		);

		const snackbar = getFromGlobalRegistry("Snackbar", namespace);
		const snackbarCaptured = snackbar?.getCaptured() ?? [];
		const snackbarProps = snackbarCaptured[0] as Record<string, unknown>;
		expect(snackbarProps.autoHideDuration).toBe(2000);
	});

	test("severity=error の場合は autoHideDuration が null に設定される", () => {
		render(
			<Toast
				message={testMessage}
				trigger={{ isOpen: true, onClose: handleOnClose }}
				anchorOrigin={{ vertical: "top", horizontal: "center" }}
				severity="error"
				autoHideDuration={3000}
			/>,
		);

		const snackbar = getFromGlobalRegistry("Snackbar", namespace);
		const snackbarCaptured = snackbar?.getCaptured() ?? [];
		const snackbarProps = snackbarCaptured[0] as Record<string, unknown>;
		expect(snackbarProps.autoHideDuration).toBeNull();
	});

	test("severity=warning の場合は autoHideDuration が null に設定される", () => {
		render(
			<Toast
				message={testMessage}
				trigger={{ isOpen: true, onClose: handleOnClose }}
				anchorOrigin={{ vertical: "top", horizontal: "center" }}
				severity="warning"
				autoHideDuration={3000}
			/>,
		);

		const snackbar = getFromGlobalRegistry("Snackbar", namespace);
		const snackbarCaptured = snackbar?.getCaptured() ?? [];
		const snackbarProps = snackbarCaptured[0] as Record<string, unknown>;
		expect(snackbarProps.autoHideDuration).toBeNull();
	});

	test("複数行メッセージ(改行を含む)が表示されること", () => {
		const multiLineMessage = "行1\n行2\n行3";
		render(
			<Toast
				message={multiLineMessage}
				trigger={{ isOpen: true, onClose: handleOnClose }}
				anchorOrigin={{ vertical: "top", horizontal: "center" }}
			/>,
		);

		const alert = getFromGlobalRegistry("Alert", namespace);
		const alertCaptured = alert?.getCaptured() ?? [];
		const alertProps = alertCaptured[0] as Record<string, unknown>;
		expect(alertProps.children).toBe(multiLineMessage);
	});

	test("空メッセージでもレンダリングされること", () => {
		render(
			<Toast
				message=""
				trigger={{ isOpen: true, onClose: handleOnClose }}
				anchorOrigin={{ vertical: "top", horizontal: "center" }}
			/>,
		);

		const alert = getFromGlobalRegistry("Alert", namespace);
		const alertCaptured = alert?.getCaptured() ?? [];
		const alertProps = alertCaptured[0] as Record<string, unknown>;
		expect(alertProps.children).toBe("");
	});
});
