import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { DefectFilterSetting } from "~/features/recipe/components/inspection";
import * as AbnormalitySlider from "~/features/recipe/components/inspection/AbnormalitySlider";
import * as DefectDisplayList from "~/features/recipe/components/inspection/DefectDisplayList";
import * as GrayscaleDiffSlider from "~/features/recipe/components/inspection/GrayscaleDiffSlider";
import * as GrayscaleSlider from "~/features/recipe/components/inspection/GrayscaleSlider";
import * as HeightSlider from "~/features/recipe/components/inspection/HeightSlider";
import * as LayerSetting from "~/features/recipe/components/inspection/LayerSetting";
import * as WidthSlider from "~/features/recipe/components/inspection/WidthSlider";

const defectDisplayListSpy = vi.spyOn(DefectDisplayList, "DefectDisplayList");
defectDisplayListSpy.mockReturnValue(<div>DefectDisplayList</div>);
const abnormalitySliderSpy = vi.spyOn(AbnormalitySlider, "AbnormalitySlider");
abnormalitySliderSpy.mockReturnValue(<div>AbnormalitySlider</div>);
const widthSliderSpy = vi.spyOn(WidthSlider, "WidthSlider");
widthSliderSpy.mockReturnValue(<div>WidthSlider</div>);
const heightSliderSpy = vi.spyOn(HeightSlider, "HeightSlider");
heightSliderSpy.mockReturnValue(<div>HeightSlider</div>);
const grayscaleSliderSpy = vi.spyOn(GrayscaleSlider, "GrayscaleSlider");
grayscaleSliderSpy.mockReturnValue(<div>GrayscaleSlider</div>);
const grayscaleDiffSliderSpy = vi.spyOn(
	GrayscaleDiffSlider,
	"GrayscaleDiffSlider",
);
grayscaleDiffSliderSpy.mockReturnValue(<div>GrayscaleDiffSlider</div>);
const layerSettingSpy = vi.spyOn(LayerSetting, "LayerSetting");
layerSettingSpy.mockReturnValue(<div>LayerSetting</div>);

describe("DefectFilterSetting Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("初期表示", () => {
		// Arrange - 特になし

		// Act - コンポーネントをレンダリング
		render(<DefectFilterSetting />);

		// Assert - Fieldsetのlegendが表示されること
		expect(screen.queryByText("Defect Filter Setting")).not.toBeNull();

		// Assert - 全ての子コンポーネントが表示されること
		const defectDisplayList = screen.queryByText("DefectDisplayList");
		const abnormalitySlider = screen.queryByText("AbnormalitySlider");
		const widthSlider = screen.queryByText("WidthSlider");
		const heightSlider = screen.queryByText("HeightSlider");
		const grayscaleSlider = screen.queryByText("GrayscaleSlider");
		const grayscaleDiffSlider = screen.queryByText("GrayscaleDiffSlider");
		const layerSetting = screen.queryByText("LayerSetting");
		expect(defectDisplayList).not.toBeNull();
		expect(abnormalitySlider).not.toBeNull();
		expect(widthSlider).not.toBeNull();
		expect(heightSlider).not.toBeNull();
		expect(grayscaleSlider).not.toBeNull();
		expect(grayscaleDiffSlider).not.toBeNull();
		expect(layerSetting).not.toBeNull();

		// Assert - 配置順が正しいこと
		const orderedNodes = [
			defectDisplayList,
			abnormalitySlider,
			widthSlider,
			heightSlider,
			grayscaleSlider,
			grayscaleDiffSlider,
			layerSetting,
		] as Node[];
		for (let i = 0; i < orderedNodes.length - 1; i += 1) {
			const current = orderedNodes[i];
			const next = orderedNodes[i + 1];
			expect(
				current.compareDocumentPosition(next) &
					Node.DOCUMENT_POSITION_FOLLOWING,
			).not.toBe(0);
		}
	});
});
