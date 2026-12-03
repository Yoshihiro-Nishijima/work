import { cleanup, render, screen } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import { TrainingProgressMonitor } from "~/features/progress-monitor";
import * as TrainingProgressDataGrid from "~/features/progress-monitor/components/TrainingProgressDataGrid";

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

const trainingProgressDataGrid = vi.spyOn(
	TrainingProgressDataGrid,
	"TrainingProgressDataGrid",
);
trainingProgressDataGrid.mockReturnValue(<div>TrainingProgressDataGrid</div>);

describe("TrainingProgressMonitor Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});
	test("TrainingProgressMonitor 描画確認", async () => {
		render(<TrainingProgressMonitor />);
		expect(screen.getByText("TrainingProgressDataGrid")).toBeTruthy();
	});
});
