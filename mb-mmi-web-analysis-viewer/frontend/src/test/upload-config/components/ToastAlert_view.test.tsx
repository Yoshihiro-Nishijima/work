import { cleanup, render } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

interface AlertProps extends Record<string, unknown> {}
interface SnackbarProps extends Record<string, unknown> {}

const namespace = "ToastAlert_view.test";
// MUI の Snackbar と Alert をモックし、渡された props を捕捉
vi.mock("@mui/material", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@mui/material")>();

	const AlertHandle = defineComponentCapture<AlertProps>("Alert", {
		testId: "alert-mock",
		renderLabel: (props) => {
			const p = props as { children?: React.ReactNode };
			return p.children ?? "ALERT";
		},
		namespace: "ToastAlert_view.test",
	});
	registerToGlobalRegistry(AlertHandle);

	const SnackbarHandle = defineComponentCapture<SnackbarProps>("Snackbar", {
		testId: "snackbar-mock",
		renderLabel: (props) => {
			const p = props as { children?: React.ReactNode };
			return p.children ?? "SNACKBAR";
		},
		namespace: "ToastAlert_view.test",
	});
	registerToGlobalRegistry(SnackbarHandle);

	return {
		...actual,
		Alert: AlertHandle.comp,
		Snackbar: SnackbarHandle.comp,
	};
});

import { ToastAlert } from "~/features/upload-config/components/ToastAlert";

const mockSetOpened = vi.fn();
const successMessage = "成功メッセージ";
const errorMessage = "エラーメッセージ";
const infoMessage = "情報メッセージ";
const warningMessage = "警告メッセージ";

describe("ToastAlert 確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		resetGlobalCaptureRegistry(namespace);
	});
	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	test("severityがsuccessの場合", () => {
		render(
			<ToastAlert severity="success" opened={true} setOpened={mockSetOpened}>
				{successMessage}
			</ToastAlert>,
		);

		const snackbar = getFromGlobalRegistry("Snackbar", namespace);
		const snackbarCaptured = snackbar?.getCaptured() ?? [];
		const snackbarProps = snackbarCaptured[0] as Record<string, unknown>;
		expect(snackbarProps.open).toBe(true);
		expect(snackbarProps.autoHideDuration).toBe(6000);

		const alert = getFromGlobalRegistry("Alert", namespace);
		const alertCaptured = alert?.getCaptured() ?? [];
		expect(alertCaptured).toHaveLength(1);
		const alertProps = alertCaptured[0] as Record<string, unknown>;
		expect(alertProps.severity).toBe("success");
		expect(alertProps.children).toBe(successMessage);
	});

	test("severityがerrorの場合", () => {
		render(
			<ToastAlert severity="error" opened={true} setOpened={mockSetOpened}>
				{errorMessage}
			</ToastAlert>,
		);

		const snackbar = getFromGlobalRegistry("Snackbar", namespace);
		const snackbarCaptured = snackbar?.getCaptured() ?? [];
		const snackbarProps = snackbarCaptured[0] as Record<string, unknown>;
		expect(snackbarProps.open).toBe(true);
		expect(snackbarProps.autoHideDuration).toBe(6000);

		const alert = getFromGlobalRegistry("Alert", namespace);
		const alertCaptured = alert?.getCaptured() ?? [];
		expect(alertCaptured).toHaveLength(1);
		const alertProps = alertCaptured[0] as Record<string, unknown>;
		expect(alertProps.severity).toBe("error");
		expect(alertProps.children).toBe(errorMessage);
	});

	test("severityがinfoの場合", () => {
		render(
			<ToastAlert severity="info" opened={true} setOpened={mockSetOpened}>
				{infoMessage}
			</ToastAlert>,
		);

		const snackbar = getFromGlobalRegistry("Snackbar", namespace);
		const snackbarCaptured = snackbar?.getCaptured() ?? [];
		const snackbarProps = snackbarCaptured[0] as Record<string, unknown>;
		expect(snackbarProps.open).toBe(true);
		expect(snackbarProps.autoHideDuration).toBe(6000);

		const alert = getFromGlobalRegistry("Alert", namespace);
		const alertCaptured = alert?.getCaptured() ?? [];
		expect(alertCaptured).toHaveLength(1);
		const alertProps = alertCaptured[0] as Record<string, unknown>;
		expect(alertProps.severity).toBe("info");
		expect(alertProps.children).toBe(infoMessage);
	});

	test("severityがwarningの場合", () => {
		render(
			<ToastAlert severity="warning" opened={true} setOpened={mockSetOpened}>
				{warningMessage}
			</ToastAlert>,
		);

		const snackbar = getFromGlobalRegistry("Snackbar", namespace);
		const snackbarCaptured = snackbar?.getCaptured() ?? [];
		const snackbarProps = snackbarCaptured[0] as Record<string, unknown>;
		expect(snackbarProps.open).toBe(true);
		expect(snackbarProps.autoHideDuration).toBe(6000);

		const alert = getFromGlobalRegistry("Alert", namespace);
		const alertCaptured = alert?.getCaptured() ?? [];
		expect(alertCaptured).toHaveLength(1);
		const alertProps = alertCaptured[0] as Record<string, unknown>;
		expect(alertProps.severity).toBe("warning");
		expect(alertProps.children).toBe(warningMessage);
	});

	test("openedがfalseの場合", () => {
		render(
			<ToastAlert severity="info" opened={false} setOpened={mockSetOpened}>
				テストメッセージ
			</ToastAlert>,
		);

		const snackbar = getFromGlobalRegistry("Snackbar", namespace);
		const snackbarCaptured = snackbar?.getCaptured() ?? [];
		const snackbarProps = snackbarCaptured[0] as Record<string, unknown>;
		expect(snackbarProps.open).toBe(false);
	});

	test("reasonが'clickaway'でhandleCloseを動作させた場合", () => {
		render(
			<ToastAlert severity="info" opened={true} setOpened={mockSetOpened}>
				テストメッセージ
			</ToastAlert>,
		);

		const snackbar = getFromGlobalRegistry("Snackbar", namespace);
		const snackbarCaptured = snackbar?.getCaptured() ?? [];
		expect(snackbarCaptured).toHaveLength(1);
		const snackbarProps = snackbarCaptured[0] as {
			onClose?: (event: React.SyntheticEvent | Event, reason?: string) => void;
		};

		// onCloseハンドラーが存在することを確認
		expect(snackbarProps.onClose).toBeDefined();

		// clickawayの理由でonCloseを呼び出す
		if (snackbarProps.onClose) {
			snackbarProps.onClose(new Event("close"), "clickaway");
		}

		// clickawayの場合、setOpenedは呼ばれない
		expect(mockSetOpened).not.toHaveBeenCalled();
	});

	test("reasonが'clickaway'以外でhandleCloseを動作させた場合", () => {
		render(
			<ToastAlert severity="info" opened={true} setOpened={mockSetOpened}>
				テストメッセージ
			</ToastAlert>,
		);

		const snackbar = getFromGlobalRegistry("Snackbar", namespace);
		const snackbarCaptured = snackbar?.getCaptured() ?? [];
		expect(snackbarCaptured).toHaveLength(1);
		const snackbarProps = snackbarCaptured[0] as {
			onClose?: (event: React.SyntheticEvent | Event, reason?: string) => void;
		};

		// onCloseハンドラーが存在することを確認
		expect(snackbarProps.onClose).toBeDefined();

		// 通常のクローズイベントでonCloseを呼び出す
		if (snackbarProps.onClose) {
			snackbarProps.onClose(new Event("close"), "escapeKeyDown");
		}

		// clickawayでない場合、setOpenedがfalseで呼ばれる
		expect(mockSetOpened).toHaveBeenCalledWith(false);
	});
});