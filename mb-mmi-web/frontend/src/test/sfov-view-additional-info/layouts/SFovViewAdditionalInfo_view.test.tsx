import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { SFovViewAdditionalInfo } from "~/features/sfov-view-additional-info/layouts/SFovViewAdditionalInfo";

import * as SFovViewDefect from "~/features/info-and-defect/layouts/SFovViewDefect";
import * as SFovViewMap from "~/features/map/layouts/SFovViewMap";
import * as SFovInfoDataGrid from "~/features/s-fov-info/components/SFovInfoDataGrid";
import * as TestRunButton from "~/features/sfov-view-additional-info/components/TestRunButton";

const SFovViewDefectSpy = vi.spyOn(SFovViewDefect, "SFovViewDefect");
SFovViewDefectSpy.mockReturnValue(
	<div data-testid="sfov-view-defect">SFovViewDefect</div>,
);
const SFovViewMapSpy = vi.spyOn(SFovViewMap, "SFovViewMap");
SFovViewMapSpy.mockReturnValue(
	<div data-testid="sfov-view-map">SFovViewMap</div>,
);
const SFovInfoDataGridSpy = vi.spyOn(SFovInfoDataGrid, "SFovInfoDataGrid");
SFovInfoDataGridSpy.mockReturnValue(
	<div data-testid="sfov-info-data-grid">SFovInfoDataGrid</div>,
);
const TestRunButtonSpy = vi.spyOn(TestRunButton, "TestRunButton");
TestRunButtonSpy.mockReturnValue(
	<div data-testid="test-run-button">TestRunButton</div>,
);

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

describe("SFovViewAdditionalInfo", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	describe("初期表示", () => {
		test("子コンポーネントが呼び出され表示される", () => {
			// Arrange:

			// Act: コンポーネントをレンダリング
			render(<SFovViewAdditionalInfo />);

			// Assert: DOMに子コンポーネントが存在することを検証
			expect(screen.queryByText("SFovViewDefect")).not.toBeNull();
			expect(screen.queryByText("SFovViewMap")).not.toBeNull();
			expect(screen.queryByText("SFovInfoDataGrid")).not.toBeNull();
			expect(screen.queryByText("TestRunButton")).not.toBeNull();
		});
	});
});
