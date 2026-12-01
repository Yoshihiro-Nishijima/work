import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as inspection from "~/features/recipe/components/inspection";
import * as defectFeatureExtractionSetting from "~/features/recipe/components/inspection/DefectFeatureExtractionSetting";
import { InspectionParam } from "~/features/recipe/layouts/InspectionParam";

// -------------------------------------------------------------
// コンポーネントのモック
// -------------------------------------------------------------
const preprocessingSpy = vi.spyOn(inspection, "Preprocessing");
preprocessingSpy.mockReturnValue(<div>Preprocessing</div>);

const detectionSettingSpy = vi.spyOn(inspection, "DetectionSetting");
detectionSettingSpy.mockReturnValue(<div>DetectionSetting</div>);

const defectFeatureExtractionSettingSpy = vi.spyOn(
	defectFeatureExtractionSetting,
	"DefectFeatureExtractionSetting",
);
defectFeatureExtractionSettingSpy.mockReturnValue(
	<div>DefectFeatureExtractionSetting</div>,
);

const defectGroupSettingSpy = vi.spyOn(inspection, "DefectGroupSetting");
defectGroupSettingSpy.mockReturnValue(<div>DefectGroupSetting</div>);

const clippingSettingSpy = vi.spyOn(inspection, "ClippingSetting");
clippingSettingSpy.mockReturnValue(<div>ClippingSetting</div>);

const defectFilterSettingSpy = vi.spyOn(inspection, "DefectFilterSetting");
defectFilterSettingSpy.mockReturnValue(<div>DefectFilterSetting</div>);

const segmentationSettingSpy = vi.spyOn(inspection, "SegmentationSetting");
segmentationSettingSpy.mockReturnValue(<div>SegmentationSetting</div>);

describe("InspectionParam", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("props未指定の場合、全てのコンポーネントが描画され、DetectionSettingのisModelReadonlyがfalseであること", () => {
		// Arrange: props未指定

		// Act: コンポーネントを描画
		render(<InspectionParam />);

		// Assert: 各コンポーネントが1回ずつレンダリングされることを検証
		expect(preprocessingSpy).toHaveBeenCalledTimes(1);
		expect(detectionSettingSpy).toHaveBeenCalledTimes(1);
		expect(defectFeatureExtractionSettingSpy).toHaveBeenCalledTimes(1);
		expect(defectGroupSettingSpy).toHaveBeenCalledTimes(1);
		expect(clippingSettingSpy).toHaveBeenCalledTimes(1);
		expect(defectFilterSettingSpy).toHaveBeenCalledTimes(1);
		expect(segmentationSettingSpy).toHaveBeenCalledTimes(1);

		// Assert: DetectionSettingに正しいプロパティが渡されることを検証
		expect(detectionSettingSpy).toHaveBeenCalledWith(
			{
				isModelReadonly: false,
			},
			{},
		);
	});

	test("isDetectionModelReadonly=trueの場合、DetectionSettingのisModelReadonlyがtrueであること", () => {
		// Arrange: isDetectionModelReadonly=true

		// Act: コンポーネントを描画
		render(<InspectionParam isDetectionModelReadonly />);

		// Assert: 各コンポーネントが1回ずつレンダリングされることを検証
		expect(preprocessingSpy).toHaveBeenCalledTimes(1);
		expect(detectionSettingSpy).toHaveBeenCalledTimes(1);
		expect(defectFeatureExtractionSettingSpy).toHaveBeenCalledTimes(1);
		expect(defectGroupSettingSpy).toHaveBeenCalledTimes(1);
		expect(clippingSettingSpy).toHaveBeenCalledTimes(1);
		expect(defectFilterSettingSpy).toHaveBeenCalledTimes(1);
		expect(segmentationSettingSpy).toHaveBeenCalledTimes(1);

		// Assert: DetectionSettingに正しいプロパティが渡されることを検証
		expect(detectionSettingSpy).toHaveBeenCalledWith(
			{
				isModelReadonly: true,
			},
			{},
		);
	});

	test("isDetectionModelReadonly=falseの場合、DetectionSettingのisModelReadonlyがfalseであること", () => {
		// Arrange: isDetectionModelReadonly=false

		// Act: コンポーネントを描画
		render(<InspectionParam isDetectionModelReadonly={false} />);

		// Assert: 各コンポーネントが1回ずつレンダリングされることを検証
		expect(preprocessingSpy).toHaveBeenCalledTimes(1);
		expect(detectionSettingSpy).toHaveBeenCalledTimes(1);
		expect(defectFeatureExtractionSettingSpy).toHaveBeenCalledTimes(1);
		expect(defectGroupSettingSpy).toHaveBeenCalledTimes(1);
		expect(clippingSettingSpy).toHaveBeenCalledTimes(1);
		expect(defectFilterSettingSpy).toHaveBeenCalledTimes(1);
		expect(segmentationSettingSpy).toHaveBeenCalledTimes(1);

		// Assert: DetectionSettingに正しいプロパティが渡されることを検証
		expect(detectionSettingSpy).toHaveBeenCalledWith(
			{
				isModelReadonly: false,
			},
			{},
		);
	});
});
