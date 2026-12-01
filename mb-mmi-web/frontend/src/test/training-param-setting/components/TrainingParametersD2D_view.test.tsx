import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as BlurParams from "~/features/training-param-setting/components/TraininableD2D/BlurParams";
import * as BrightnessParams from "~/features/training-param-setting/components/TraininableD2D/BrightnessParams";
import * as ReExecuteSegmentationButton from "~/features/training-param-setting/components/TraininableD2D/ReExecuteSegmentationButton";
import * as SegmentationParams from "~/features/training-param-setting/components/TraininableD2D/SegmentationParams";
import * as TrainingCountParams from "~/features/training-param-setting/components/TraininableD2D/TrainingCountParams";
import * as ZoomParams from "~/features/training-param-setting/components/TraininableD2D/ZoomParams";
import { TrainingParametersD2D } from "~/features/training-param-setting/components/TrainingParametersD2D";

const trainingCounterParamsSpy = vi.spyOn(
	TrainingCountParams,
	"TrainingCountParams",
);
trainingCounterParamsSpy.mockReturnValue(<div>TrainingCountParams</div>);
const brightnessParamsSpy = vi.spyOn(BrightnessParams, "BrightnessParams");
brightnessParamsSpy.mockReturnValue(<div>BrightnessParams</div>);
const blurParamsSpy = vi.spyOn(BlurParams, "BlurParams");
blurParamsSpy.mockReturnValue(<div>BlurParams</div>);
const zoomParamsSpy = vi.spyOn(ZoomParams, "ZoomParams");
zoomParamsSpy.mockReturnValue(<div>ZoomParams</div>);
const segmentationParamsSpy = vi.spyOn(
	SegmentationParams,
	"SegmentationParams",
);
segmentationParamsSpy.mockReturnValue(<div>SegmentationParams</div>);
const reExecuteSegmentationButtonSpy = vi.spyOn(
	ReExecuteSegmentationButton,
	"ReExecuteSegmentationButton",
);
reExecuteSegmentationButtonSpy.mockReturnValue(
	<div>ReExecuteSegmentationButton</div>,
);

describe("TrainingParametersD2D", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("isBaseModelUsing=true のとき子コンポーネントに true を渡す", () => {
		// Arrange
		// Act
		render(<TrainingParametersD2D isBaseModelUsing />);

		// Assert: ReExecuteSegmentationButton に true が渡されていることを確認
		expect(trainingCounterParamsSpy).toBeCalled();
		expect(brightnessParamsSpy).toBeCalled();
		expect(blurParamsSpy).toBeCalled();
		expect(zoomParamsSpy).toBeCalled();
		expect(segmentationParamsSpy).toBeCalled();
		expect(reExecuteSegmentationButtonSpy).toBeCalledWith(
			expect.objectContaining({ isBaseModelUsing: true }),
			{},
		);
	});

	test("isBaseModelUsing=false のとき子コンポーネントに false を渡す", () => {
		// Arrange
		// Act
		render(<TrainingParametersD2D isBaseModelUsing={false} />);

		// Assert: ReExecuteSegmentationButton に false が渡されていることを確認
		expect(trainingCounterParamsSpy).toBeCalled();
		expect(brightnessParamsSpy).toBeCalled();
		expect(blurParamsSpy).toBeCalled();
		expect(zoomParamsSpy).toBeCalled();
		expect(segmentationParamsSpy).toBeCalled();
		expect(reExecuteSegmentationButtonSpy).toBeCalledWith(
			expect.objectContaining({ isBaseModelUsing: false }),
			{},
		);
	});

	test("isBaseModelUsing=undefined のとき子コンポーネントに undefined を渡す", () => {
		// Arrange
		// Act
		render(<TrainingParametersD2D isBaseModelUsing={undefined} />);

		// Assert: ReExecuteSegmentationButton に undefined が渡されていることを確認
		expect(trainingCounterParamsSpy).toBeCalled();
		expect(brightnessParamsSpy).toBeCalled();
		expect(blurParamsSpy).toBeCalled();
		expect(zoomParamsSpy).toBeCalled();
		expect(segmentationParamsSpy).toBeCalled();
		expect(reExecuteSegmentationButtonSpy).toBeCalledWith(
			expect.objectContaining({ isBaseModelUsing: undefined }),
			{},
		);
	});
});
