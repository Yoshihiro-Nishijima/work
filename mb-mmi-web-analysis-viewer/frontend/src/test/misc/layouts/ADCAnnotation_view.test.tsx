import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as TitleBar from "~/components/elements";
import { ADC_ANNOTATION_VIEWER_PATH } from "~/config";
import * as ADCDatasetDataGrid from "~/features/adc-annotation/components/ADCDatasetDataGrid";
import * as ADCHelpButton from "~/features/adc-annotation/components/ADCHelpButton";
import * as ADCImageList from "~/features/adc-annotation/components/ADCImageList";
import * as useDataset from "~/features/adc-annotation/hooks/useDataset";
import * as ADCToolBar from "~/features/adc-annotation/layouts/ADCToolBar";
import { ADCAnnotation } from "~/features/misc/layouts/ADCAnnotation";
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

const useDataSetSpy = vi.spyOn(useDataset, "useDataset");
const setDatasetName = vi.fn();
const setDatasetType = vi.fn();

useDataSetSpy.mockReturnValue({
	datasetName: "TestDataset",
	datasetType: "ADC",
	setDatasetName,
	setDatasetType,
});

// 子コンポーネントをスパイして単純化
const titleBarSpy = vi.spyOn(TitleBar, "TitleBar");
titleBarSpy.mockReturnValue(<div>TitleBar:ADC Annotation</div>);
const adcImageListSpy = vi.spyOn(ADCImageList, "ADCImageList");
adcImageListSpy.mockReturnValue(<div>ADCImageList</div>);
const adcToolBarSpy = vi.spyOn(ADCToolBar, "ADCToolBar");
adcToolBarSpy.mockReturnValue(<div>ADCToolBar</div>);
const adcDatasetDataGridSpy = vi.spyOn(
	ADCDatasetDataGrid,
	"ADCDatasetDataGrid",
);
adcDatasetDataGridSpy.mockReturnValue(<div>ADCDatasetDataGrid</div>);
const adcHelpButtonSpy = vi.spyOn(ADCHelpButton, "ADCHelpButton");
adcHelpButtonSpy.mockReturnValue(<div>ADCHelpButton</div>);
const userMenuBarSpy = vi.spyOn(UserMenuBar, "UserMenuBar");
userMenuBarSpy.mockReturnValue(<div>UserMenuBar</div>);

describe("ADCAnnotation Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("初期描画: document.title と子要素", () => {
		// Arrange
		const datasetName = "TestDataset";
		Object.defineProperty(window, "location", {
			value: {
				href: "",
				pathname: `${ADC_ANNOTATION_VIEWER_PATH}/${datasetName}`,
				search: "",
				hostname: "",
			},
			writable: true,
		});

		// Act
		render(<ADCAnnotation />);

		// Assert
		expect(setDatasetName).toBeCalledWith(datasetName);
		expect(setDatasetType).toBeCalledWith("ADC");

		expect(document.title).toBe("ADC Annotation");
		expect(screen.queryByText("TitleBar:ADC Annotation")).not.toBeNull();
		expect(titleBarSpy).toBeCalledWith(
			expect.objectContaining({ title: `ADC Annotation / ${datasetName}` }),
			{},
		);
		expect(screen.queryByText("ADCDatasetDataGrid")).not.toBeNull();
		expect(screen.queryByText("ADCToolBar")).not.toBeNull();
		expect(screen.queryByText("ADCImageList")).not.toBeNull();
		expect(screen.queryByText("ADCHelpButton")).not.toBeNull();
		expect(screen.queryByText("UserMenuBar")).not.toBeNull();
		expect(titleBarSpy).toBeCalled();
		expect(adcImageListSpy).toBeCalled();
		expect(adcToolBarSpy).toBeCalled();
		expect(adcDatasetDataGridSpy).toBeCalled();
		expect(adcHelpButtonSpy).toBeCalled();
		expect(userMenuBarSpy).toBeCalled();
	});
});
