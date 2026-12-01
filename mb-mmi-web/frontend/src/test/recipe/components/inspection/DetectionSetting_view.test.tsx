import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { DetectionSetting } from "~/features/recipe/components/inspection";
import * as inspection from "~/features/recipe/components/inspection";

const algorithmVersionRadioSpy = vi.spyOn(inspection, "AlgorithmVersionRadio");
algorithmVersionRadioSpy.mockReturnValue(<div>AlgorithmVersionRadio</div>);
const modelListBoxSpy = vi.spyOn(inspection, "ModelListBox");
modelListBoxSpy.mockReturnValue(<div>ModelListBox</div>);
const matchingDownscaleFactorSelectSpy = vi.spyOn(
	inspection,
	"MatchingDownscaleFactorSelect",
);
matchingDownscaleFactorSelectSpy.mockReturnValue(
	<div>MatchingDownscaleFactorSelect</div>,
);
const thresholdInputSpy = vi.spyOn(inspection, "ThresholdInput");
thresholdInputSpy.mockReturnValue(<div>ThresholdInput</div>);
const toleranceDistanceInputSpy = vi.spyOn(
	inspection,
	"ToleranceDistanceInput",
);
toleranceDistanceInputSpy.mockReturnValue(<div>ToleranceDistanceInput</div>);
const positiveGainInputSpy = vi.spyOn(inspection, "PositiveGainInput");
positiveGainInputSpy.mockReturnValue(<div>PositiveGainInput</div>);
const negativeGainInputSpy = vi.spyOn(inspection, "NegativeGainInput");
negativeGainInputSpy.mockReturnValue(<div>NegativeGainInput</div>);
const searchAreaInputSpy = vi.spyOn(inspection, "SearchAreaInput");
searchAreaInputSpy.mockReturnValue(<div>SearchAreaInput</div>);

describe("DetectionSetting Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("DetectionSetting 全ての子コンポーネントが表示されること", () => {
		// Arrange: 特になし

		// Act: コンポーネントをレンダリング
		render(<DetectionSetting isModelReadonly={false} />);

		// Assert: 各子コンポーネントのテキストが表示されること
		expect(screen.queryByText("ModelListBox")).not.toBeNull();
		expect(screen.queryByText("AlgorithmVersionRadio")).not.toBeNull();
		expect(screen.queryByText("MatchingDownscaleFactorSelect")).not.toBeNull();
		expect(screen.queryByText("SearchAreaInput")).not.toBeNull();
		expect(screen.queryByText("ThresholdInput")).not.toBeNull();
		expect(screen.queryByText("ToleranceDistanceInput")).not.toBeNull();
		expect(screen.queryByText("PositiveGainInput")).not.toBeNull();
		expect(screen.queryByText("NegativeGainInput")).not.toBeNull();
	});

	test("DetectionSetting Fieldsetのlegendが正しく表示されること", () => {
		// Arrange: 特になし

		// Act: コンポーネントをレンダリング
		render(<DetectionSetting isModelReadonly={false} />);

		// Assert: "Detection Setting"のテキストが表示されること
		expect(screen.queryByText("Detection Setting")).not.toBeNull();
	});

	test("DetectionSetting isModelReadonly=false時にModelListBoxがreadonly=falseになること", () => {
		// Arrange: isModelReadonly=false でレンダリング準備
		const isModelReadonly = false;

		// Act: コンポーネントをレンダリング
		render(<DetectionSetting isModelReadonly={isModelReadonly} />);

		// Assert: ModelListBoxのisReadonlyがfalseであること
		const modelListBox = modelListBoxSpy.mock.calls[0][0];
		expect(modelListBox.isReadonly).toBe(false);
	});
	test("DetectionSetting isModelReadonly=true時にModelListBoxがreadonly=trueになること", () => {
		// Arrange: isModelReadonly=true でレンダリング準備
		const isModelReadonly = true;

		// Act: コンポーネントをレンダリング
		render(<DetectionSetting isModelReadonly={isModelReadonly} />);

		// Assert: ModelListBoxのisReadonlyがtrueであること
		const modelListBox = modelListBoxSpy.mock.calls[0][0];
		expect(modelListBox.isReadonly).toBe(true);
	});
});
