import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { PROGRESS_MONITOR_PATH } from "~/config";
import * as InfoAndDefect from "~/features/info-and-defect/layouts/InfoAndDefect";
import * as useResultName from "~/features/misc/hooks/useResultName";
import ProgressMonitor from "~/features/misc/layouts/ProgressMonitor";
import * as SFovImage from "~/features/s-fov-image/layouts/SFovImage";
import * as SFovList from "~/features/s-fov-list/layouts/SFovList";
import * as UserMenuBar from "~/features/users/layouts/UserMenuBar";

// Allotment内で使用しているResize用モック定義 ---------------
let _instanceResize: ResizeObserver | null = null;
let _callbackResize: ResizeObserverCallback | null = null;
global.ResizeObserver = class mockResizeObjerver {
	constructor(callback: ResizeObserverCallback) {
		_instanceResize = this;
		_callbackResize = callback;
	}
	disconnect(): void {}
	observe(_target: Element, _options?: ResizeObserverOptions): void {}
	unobserve(_target: Element): void {}
};
// ---------------------------------------------------------

const { AllotmentPaneMock } = vi.hoisted(() => ({
	AllotmentPaneMock: vi.fn(({ children }: { children: React.ReactNode }) => (
		<div>{children}</div>
	)),
}));

vi.mock("allotment", () => ({
	Allotment: Object.assign(
		({ children }: { children: React.ReactNode }) => <div>{children}</div>,
		{
			Pane: AllotmentPaneMock,
		},
	),
}));

const useResultNameSpy = vi.spyOn(useResultName, "useResultName");
const resultName = "result";
const toolData = "toolData";
const setResultName = vi.fn();
useResultNameSpy.mockReturnValue({ resultName, toolData, setResultName });

const SFovListSpy = vi.spyOn(SFovList, "SFovList");
SFovListSpy.mockReturnValue(<div>SFovList</div>);
const SFovImageSpy = vi.spyOn(SFovImage, "SFovImage");
SFovImageSpy.mockReturnValue(<div>SFovImage</div>);
const InfoAndDefectSpy = vi.spyOn(InfoAndDefect, "InfoAndDefect");
InfoAndDefectSpy.mockReturnValue(<div>InfoAndDefect</div>);
const userMenuBarSpy = vi.spyOn(UserMenuBar, "UserMenuBar");
userMenuBarSpy.mockReturnValue(<div>UserMenuBar</div>);

describe("ProgressMonitor", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("pathParamsが空でない場合", async () => {
		// Arrange: URLパスを設定
		Object.defineProperty(window, "location", {
			value: {
				href: "",
				pathname: `${PROGRESS_MONITOR_PATH}/${resultName}/1-1`,
				search: "",
				hostname: "",
			},
			writable: true,
		});

		// Act: コンポーネントをレンダリング
		const { queryByText } = render(<ProgressMonitor />);

		// Assert
		expect(document.title).toBe("Progress Monitor");
		expect(queryByText("SFovList")).not.toBeNull();
		expect(queryByText("SFovImage")).not.toBeNull();
		expect(queryByText("InfoAndDefect")).not.toBeNull();
		expect(queryByText("UserMenuBar")).not.toBeNull();

		expect(AllotmentPaneMock.mock.calls[1][0]).toMatchObject({
			maxSize: Number.POSITIVE_INFINITY,
		});
		await waitFor(() => {
			expect(setResultName).toHaveBeenCalledWith(resultName);
		});
	});

	test("pathParamsが空の場合", async () => {
		// Arrange: URLパスをPROGRESS_MONITOR_PATHのみに設定
		Object.defineProperty(window, "location", {
			value: {
				href: "",
				pathname: `${PROGRESS_MONITOR_PATH}/`,
				search: "",
				hostname: "",
			},
			writable: true,
		});

		// Act: コンポーネントをレンダリング
		const { queryByText } = render(<ProgressMonitor />);

		// Assert
		expect(document.title).toBe("Progress Monitor");
		expect(queryByText("SFovList")).not.toBeNull();
		expect(queryByText("SFovImage")).not.toBeNull();
		expect(queryByText("InfoAndDefect")).not.toBeNull();
		expect(queryByText("UserMenuBar")).not.toBeNull();

		expect(AllotmentPaneMock.mock.calls[1][0]).toMatchObject({
			maxSize: Number.POSITIVE_INFINITY,
		});

		// Assert: setResultNameが空文字列で呼ばれる
		await waitFor(() => {
			expect(setResultName).toHaveBeenCalledWith("");
		});
	});
});
