import { cleanup, render } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import * as useLoginSuccess from "~/features/login/hooks/useLogin";
import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

const namespace = "LoginErrorMessage_view.test";
vi.mock("@mui/material", () => {
	const handle = defineComponentCapture("Typography", {
		testId: "typography-mock",
		renderLabel: () => "TYPOGRAPHY",
		namespace: "LoginErrorMessage_view.test",
	});
	registerToGlobalRegistry(handle);
	return { Typography: handle.comp };
});

import { LoginErrorMesseage } from "~/features/login/components/LoginErrorMesseage";

describe("LoginErrorMesseage Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		resetGlobalCaptureRegistry(namespace);
	});
	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});
	test("hasLoginSuccessがfalseの場合、エラーメッセージ表示", async () => {
		const useLoginSuccessSpy = vi.spyOn(useLoginSuccess, "useLoginSuccess");
		useLoginSuccessSpy.mockReturnValue(false);

		const { queryByTestId } = render(<LoginErrorMesseage />);
		expect(queryByTestId("typography-mock")).not.toBeNull();

		const typographyComponent = getFromGlobalRegistry("Typography", namespace);
		expect(typographyComponent).toBeDefined();
		const last = typographyComponent?.getLast();
		expect(last).toMatchObject({ children: "Invalid loginId or password." });
	});
	test("hasLoginSuccessがtrueの場合、エラーメッセージ非表示", async () => {
		const useLoginSuccessSpy = vi.spyOn(useLoginSuccess, "useLoginSuccess");
		useLoginSuccessSpy.mockReturnValue(true);

		const { queryByTestId } = render(<LoginErrorMesseage />);
		expect(queryByTestId("typography-mock")).not.toBeNull();

		const typographyComponent = getFromGlobalRegistry("Typography", namespace);
		expect(typographyComponent).toBeDefined();
		const last = typographyComponent?.getLast();
		expect(last).not.toMatchObject({
			children: "Invalid loginId or password.",
		});
	});
});
