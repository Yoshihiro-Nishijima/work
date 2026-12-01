import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as Fieldset from "~/components/layouts";
import { CustomLayerSetting } from "~/features/recipe/components/custom";
import * as SizeXY from "~/features/recipe/components/custom";
import * as PitchXY from "~/features/recipe/components/custom";
import * as ShiftXY from "~/features/recipe/components/custom";

const sizeXYSpy = vi.spyOn(SizeXY, "SizeXY");
sizeXYSpy.mockReturnValue(<div>SizeXY</div>);
const pitchXYSpy = vi.spyOn(PitchXY, "PitchXY");
pitchXYSpy.mockReturnValue(<div>PitchXY</div>);
const shiftXYSpy = vi.spyOn(ShiftXY, "ShiftXY");
shiftXYSpy.mockReturnValue(<div>ShiftXY</div>);
const fieldsetSpy = vi.spyOn(Fieldset, "Fieldset");

describe("CustomLayerSetting確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("CustomLayerSetting確認  isReadOnly:false", async () => {
		render(<CustomLayerSetting />);

		const fieldset = fieldsetSpy.mock.calls[0][0];
		expect(fieldset.legend).toEqual("Layout Setting");
		const sizeXY = sizeXYSpy.mock.calls[0][0];
		expect(sizeXY.isReadonly).toEqual(false);
		const pitchXY = pitchXYSpy.mock.calls[0][0];
		expect(pitchXY.isReadonly).toEqual(false);
		const shiftXY = shiftXYSpy.mock.calls[0][0];
		expect(shiftXY.isReadonly).toEqual(false);
	});

	test("CustomLayerSetting確認  isReadOnly:true", async () => {
		render(<CustomLayerSetting isReadonly />);

		const fieldset = fieldsetSpy.mock.calls[0][0];
		expect(fieldset.legend).toEqual("Layout Setting");
		const sizeXY = sizeXYSpy.mock.calls[0][0];
		expect(sizeXY.isReadonly).toEqual(true);
		const pitchXY = pitchXYSpy.mock.calls[0][0];
		expect(pitchXY.isReadonly).toEqual(true);
		const shiftXY = shiftXYSpy.mock.calls[0][0];
		expect(shiftXY.isReadonly).toEqual(true);
	});
});
