import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import Segmentation from "~/features/misc/layouts/Segmentation";
import * as SegmentationImageList from "~/features/segmentation-image-list/layouts/SegmentationImageList";
import * as SegmentationImage from "~/features/segmentation-image/layouts/SegmentationImage";

import * as TitleBar from "~/components/elements";
import * as useModel from "~/features/misc/hooks/useModel";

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

const TitleBarSpy = vi.spyOn(TitleBar, "TitleBar");
TitleBarSpy.mockReturnValue(<div>TitleBar</div>);

const SegmentationImageListSpy = vi.spyOn(
	SegmentationImageList,
	"SegmentationImageList",
);
SegmentationImageListSpy.mockReturnValue(<div>SegmentationImageList</div>);

const SegmentationImageSpy = vi.spyOn(SegmentationImage, "SegmentationImage");
SegmentationImageSpy.mockReturnValue(<div>SegmentationImage</div>);

const useModelSpy = vi.spyOn(useModel, "useModel");
const model: string = "";
const setModel = vi.fn();
useModelSpy.mockReturnValue({
	model,
	setModel,
});

describe("Segmentation", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("pathParamsが空でない場合", () => {
		// Arrange: URLパスを設定
		Object.defineProperty(window, "location", {
			value: {
				href: "",
				pathname: "/segmentation/testModelName",
				search: "",
				hostname: "",
			},
			writable: true,
		});

		// Act: コンポーネントをレンダリング
		const { queryByText } = render(<Segmentation />);

		// Assert
		expect(setModel).toBeCalledWith("testModelName");

		expect(document.title).toBe("Segmentation");
		expect(TitleBarSpy).toBeCalledWith(
			expect.objectContaining({ title: "Segmentation" }),
			{},
		);
		expect(queryByText("SegmentationImageList")).not.toBeNull();
		expect(queryByText("SegmentationImage")).not.toBeNull();
	});

	test("pathParamsが空の場合", () => {
		// Arrange: URLパスをSEGMENTATION_PATHのみに設定
		Object.defineProperty(window, "location", {
			value: {
				href: "",
				pathname: "/segmentation/",
				search: "",
				hostname: "",
			},
			writable: true,
		});

		// Act: コンポーネントをレンダリング
		const { queryByText } = render(<Segmentation />);

		// Assert: setModelが空文字列で呼ばれる
		expect(setModel).toBeCalledWith("");

		expect(document.title).toBe("Segmentation");
		expect(TitleBarSpy).toBeCalledWith(
			expect.objectContaining({ title: "Segmentation" }),
			{},
		);
		expect(queryByText("SegmentationImageList")).not.toBeNull();
		expect(queryByText("SegmentationImage")).not.toBeNull();
	});
});
