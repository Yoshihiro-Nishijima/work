import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import * as UserMenuBar from "~/features/users/layouts/UserMenuBar";

import Management from "~/features/misc/layouts/Management";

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

const jobManagerText = "JobManagerComponent";
const configurationText = "ConfigurationComponent";
const logsText = "logsComponent";

const userMenuBarSpy = vi.spyOn(UserMenuBar, "UserMenuBar");
userMenuBarSpy.mockReturnValue(<div>UserMenuBar</div>);

describe("Management Render確認", () => {
	beforeEach(() => {
		vi.mock("~/features/misc/layouts/JobManager", async () => {
			const actual = await vi.importActual(
				"~/features/misc/layouts/JobManager",
			);
			return {
				...actual,
				JobManager: (): JSX.Element => {
					return <div key={0}>{jobManagerText}</div>;
				},
			};
		});
		vi.mock("~/features/misc/layouts/Configuration", async () => {
			const actual = await vi.importActual(
				"~/features/misc/layouts/Configuration",
			);
			return {
				...actual,
				Configuration: (): JSX.Element => {
					return <div key={1}>{configurationText}</div>;
				},
			};
		});
		vi.mock("~/features/misc/layouts/Logs", async () => {
			const actual = await vi.importActual("~/features/misc/layouts/Logs");
			return {
				...actual,
				Logs: (): JSX.Element => {
					return <div key={2}>{logsText}</div>;
				},
			};
		});
	});
	afterEach(() => {
		cleanup();
	});

	test("Management 描画確認", async () => {
		render(<Management />);
		// タブボタン確認
		expect(screen.queryByText("JobManager")).not.toBeNull();
		expect(screen.queryByText("Configuration")).not.toBeNull();
		expect(screen.queryByText("Logs")).not.toBeNull();
		// ボタン確認
		expect(screen.queryByText("ADC Training")).not.toBeNull();
		//コンポーネント表示（表示状態を確認）
		const jobManagerEl = screen.queryByText(jobManagerText);
		expect(jobManagerEl).not.toBeNull();
		const jobManagerPanel = jobManagerEl?.closest('[role="tabpanel"]');
		expect(jobManagerPanel?.getAttribute("style")).toContain("display: block");

		const configurationEl = screen.queryByText(configurationText);
		if (configurationEl) {
			const configurationPanel = configurationEl.closest('[role="tabpanel"]');
			expect(configurationPanel?.getAttribute("style")).toContain(
				"display: none",
			);
		}

		const logsEl = screen.queryByText(logsText);
		if (logsEl) {
			const logsPanel = logsEl.closest('[role="tabpanel"]');
			expect(logsPanel?.getAttribute("style")).toContain("display: none");
		}

		expect(screen.queryByText("UserMenuBar")).not.toBeNull();
	});
});
