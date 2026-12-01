import { cleanup, render } from "@testing-library/react";
import type React from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { ReUploadToasts } from "~/features/job-manager-info/components/ReUploadToasts";

type ToastAlertProps = {
	opened: boolean;
	setOpened: React.Dispatch<React.SetStateAction<boolean>>;
	severity?: "success" | "info" | "error";
	children?: React.ReactNode;
};

const capturedProps: ToastAlertProps[] = [];

vi.mock("~/features/upload-config/components/ToastAlert", () => {
	return {
		ToastAlert: (props: ToastAlertProps) => {
			capturedProps.push(props);
			return <div data-testid="toast-mock">{props.children}</div>;
		},
	};
});

describe("ReUploadToasts 確認", () => {
	afterEach(() => {
		cleanup();
		capturedProps.length = 0;
		vi.clearAllMocks();
	});

	const failureText = "connected error";
	const setSuccessOpened = vi.fn();
	const setStartedOpened = vi.fn();
	const setFailureOpened = vi.fn();

	test("startedOpened=trueの場合の描画確認", () => {
		const { queryByText } = render(
			<ReUploadToasts
				successOpened={false}
				setSuccessOpened={setSuccessOpened}
				startedOpened={true}
				setStartedOpened={setStartedOpened}
				failureOpened={false}
				setFailureOpened={setFailureOpened}
				failureText={failureText}
			/>,
		);

		expect(capturedProps[1].opened).toBe(true);
		expect(capturedProps[1].severity).toBe("info");
		expect(capturedProps[1].setOpened).toBe(setStartedOpened);
		expect(queryByText("Re-upload started...")).not.toBeNull();
	});

	test("successOpened=trueの場合の描画確認", () => {
		const { queryByText } = render(
			<ReUploadToasts
				successOpened={true}
				setSuccessOpened={setSuccessOpened}
				startedOpened={false}
				setStartedOpened={setStartedOpened}
				failureOpened={false}
				setFailureOpened={setFailureOpened}
				failureText={""}
			/>,
		);

		expect(capturedProps[0].opened).toBe(true);
		expect(capturedProps[0].severity).toBe("success");
		expect(capturedProps[0].setOpened).toBe(setSuccessOpened);
		expect(queryByText("Re-upload success")).not.toBeNull();
	});

	test("failureOpened=true failureText指定なしの場合の描画確認", () => {
		const { queryByText } = render(
			<ReUploadToasts
				successOpened={false}
				setSuccessOpened={setSuccessOpened}
				startedOpened={false}
				setStartedOpened={setStartedOpened}
				failureOpened={true}
				setFailureOpened={setFailureOpened}
				failureText={""}
			/>,
		);

		expect(capturedProps[2].opened).toBe(true);
		expect(capturedProps[2].severity).toBe("error");
		expect(capturedProps[2].setOpened).toBe(setFailureOpened);
		expect(queryByText("Re-upload failed")).not.toBeNull();
		expect(queryByText("(reason: unknown)")).not.toBeNull();
	});

	test("failureOpened=true failureText指定ありの場合の描画確認", () => {
		const { queryByText } = render(
			<ReUploadToasts
				successOpened={false}
				setSuccessOpened={setSuccessOpened}
				startedOpened={false}
				setStartedOpened={setStartedOpened}
				failureOpened={true}
				setFailureOpened={setFailureOpened}
				failureText={failureText}
			/>,
		);

		expect(capturedProps[2].opened).toBe(true);
		expect(capturedProps[2].severity).toBe("error");
		expect(capturedProps[2].setOpened).toBe(setFailureOpened);
		expect(queryByText("Re-upload failed")).not.toBeNull();
		expect(queryByText(`(reason: ${failureText})`)).not.toBeNull();
	});
});
