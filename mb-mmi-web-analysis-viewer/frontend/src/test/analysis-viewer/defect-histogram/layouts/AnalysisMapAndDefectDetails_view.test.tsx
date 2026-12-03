import { act, cleanup, render, screen } from "@testing-library/react";
import { Provider, createStore } from "jotai";
import type React from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const allotmentMock = vi.hoisted(() => {
	const Component = (props: { children?: React.ReactNode }) => (
		<div>{props.children}</div>
	);
	return Object.assign(Component, { Pane: Component });
});
const histogramVisibility = vi.hoisted(() => ({ visible: false }));

vi.mock("allotment", () => ({ Allotment: allotmentMock }));
vi.mock("~/features/analysis-viewer/map/layouts/AnalysisMap", () => ({
	AnalysisMap: () => <div data-testid="analysis-map" />,
}));
vi.mock(
	"~/features/analysis-viewer/defect-histogram/components/DefectHistogramPanel",
	() => ({
		DefectHistogramPanel: () => <div data-testid="defect-histogram-panel" />,
	}),
);
vi.mock(
	"~/features/analysis-viewer/defect-histogram/hooks/useDefectHistogram",
	() => ({
		useAnalysisDefectHistogramPanel: () => histogramVisibility,
	}),
);

import { AnalysisMapAndDefectDetails } from "~/features/analysis-viewer/defect-histogram/layouts/AnalysisMapAndDefectDetails";
import {
	analysisMapAreaHeightAtom,
	analysisMapAreaWidthAtom,
} from "~/features/analysis-viewer/map/hooks/useMapAreaInfo";
import type { AnalysisMapProps } from "~/features/analysis-viewer/map/layouts/AnalysisMap";

type MockResizeObserverEntry = Pick<ResizeObserverEntry, "contentRect"> &
	Partial<ResizeObserverEntry>;

const originalResizeObserver = globalThis.ResizeObserver;
let resizeObserverCallback: ResizeObserverCallback | undefined;
let observedElement: Element | undefined;
let observeCount = 0;
let disconnectCount = 0;
class MockResizeObserver {
	constructor(callback: ResizeObserverCallback) {
		resizeObserverCallback = callback;
	}

	observe(target: Element): void {
		observedElement = target;
		observeCount += 1;
	}

	disconnect(): void {
		disconnectCount += 1;
	}

	unobserve(): void {}
}

const props: AnalysisMapProps = {
	isShowHeatMap: false,
	showHeatMap: false,
	onIsShowHeatMapChange: vi.fn(),
	onMaxChipCountReady: vi.fn(),
	colorMapSettings: { maxCount: 1, presetId: "orange-brown" },
	maxChipCount: null,
	onOpenColorMapSettings: vi.fn(),
};

const emitResize = (width: number, height: number): void => {
	const entry = {
		contentRect: { width, height },
	} as MockResizeObserverEntry as ResizeObserverEntry;
	resizeObserverCallback?.([entry], {} as ResizeObserver);
};

describe("AnalysisMapAndDefectDetails", () => {
	beforeEach(() => {
		globalThis.ResizeObserver =
			MockResizeObserver as unknown as typeof ResizeObserver;
	});

	afterEach(() => {
		cleanup();
		resizeObserverCallback = undefined;
		observedElement = undefined;
		observeCount = 0;
		disconnectCount = 0;
		histogramVisibility.visible = false;
		globalThis.ResizeObserver = originalResizeObserver;
		vi.restoreAllMocks();
	});

	test("HistogramがvisibleのときだけMap Paneと並べて表示する", () => {
		vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
			new DOMRect(0, 0, 720, 460),
		);
		const store = createStore();
		const view = render(
			<Provider store={store}>
				<AnalysisMapAndDefectDetails {...props} />
			</Provider>,
		);

		const analysisMap = screen.getByTestId("analysis-map");
		expect(analysisMap).toBeTruthy();
		expect(store.get(analysisMapAreaWidthAtom)).toBe(720);
		expect(store.get(analysisMapAreaHeightAtom)).toBe(460);
		expect(screen.queryByTestId("defect-histogram-panel")).toBeNull();

		histogramVisibility.visible = true;
		view.rerender(
			<Provider store={store}>
				<AnalysisMapAndDefectDetails {...props} />
			</Provider>,
		);

		expect(screen.getByTestId("analysis-map")).toBe(analysisMap);
		expect(screen.getByTestId("defect-histogram-panel")).toBeTruthy();
		expect(store.get(analysisMapAreaWidthAtom)).toBe(720);
		expect(store.get(analysisMapAreaHeightAtom)).toBe(460);
	});

	test("初回実寸を反映してからMapを描画し、その後のサイズ変更は追跡しない", () => {
		const store = createStore();
		vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
			new DOMRect(0, 0, 720, 460),
		);
		const view = render(
			<Provider store={store}>
				<AnalysisMapAndDefectDetails {...props} />
			</Provider>,
		);

		expect(screen.getByTestId("analysis-map")).toBeTruthy();
		expect(store.get(analysisMapAreaWidthAtom)).toBe(720);
		expect(store.get(analysisMapAreaHeightAtom)).toBe(460);
		expect(observeCount).toBe(0);
		let widthNotifications = 0;
		let heightNotifications = 0;
		const unsubscribeWidth = store.sub(analysisMapAreaWidthAtom, () => {
			widthNotifications += 1;
		});
		const unsubscribeHeight = store.sub(analysisMapAreaHeightAtom, () => {
			heightNotifications += 1;
		});

		act(() => emitResize(720, 460));
		act(() => emitResize(640, 400));
		expect(store.get(analysisMapAreaWidthAtom)).toBe(720);
		expect(store.get(analysisMapAreaHeightAtom)).toBe(460);
		expect(widthNotifications).toBe(0);
		expect(heightNotifications).toBe(0);

		unsubscribeWidth();
		unsubscribeHeight();
		view.unmount();
		expect(disconnectCount).toBe(0);
	});

	test("初期実寸が未確定ならMapを待機し、最初の有効なResizeObserver寸法後に描画する", () => {
		const store = createStore();
		vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
			new DOMRect(0, 0, 0, 0),
		);
		const view = render(
			<Provider store={store}>
				<AnalysisMapAndDefectDetails {...props} />
			</Provider>,
		);

		expect(screen.queryByTestId("analysis-map")).toBeNull();
		expect(observedElement).toBeInstanceOf(HTMLDivElement);
		expect((observedElement as HTMLDivElement).style.position).toBe("relative");
		expect(observeCount).toBe(1);

		act(() => emitResize(0, 0));
		expect(store.get(analysisMapAreaWidthAtom)).not.toBe(0);
		expect(store.get(analysisMapAreaHeightAtom)).not.toBe(0);

		act(() => emitResize(720, 460));
		expect(store.get(analysisMapAreaWidthAtom)).toBe(720);
		expect(store.get(analysisMapAreaHeightAtom)).toBe(460);
		expect(screen.getByTestId("analysis-map")).toBeTruthy();
		expect(disconnectCount).toBe(1);

		act(() => emitResize(640, 400));
		expect(store.get(analysisMapAreaWidthAtom)).toBe(720);
		expect(store.get(analysisMapAreaHeightAtom)).toBe(460);

		view.unmount();
		expect(disconnectCount).toBe(1);
	});
});
