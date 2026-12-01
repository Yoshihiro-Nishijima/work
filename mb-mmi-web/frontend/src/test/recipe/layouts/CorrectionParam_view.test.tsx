import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as CorrectionMagXY from "~/features/recipe/components/correction/CorrectionMagXY";
import * as CorrectionRotation from "~/features/recipe/components/correction/CorrectionRotation";
import * as DigitalABCC from "~/features/recipe/components/correction/DigitalABCC";
import { CorrectionParam } from "~/features/recipe/layouts/CorrectionParam";

// -------------------------------------------------------------
// コンポーネントのモック
// -------------------------------------------------------------
const correctionMagXYSpy = vi.spyOn(CorrectionMagXY, "CorrectionMagXY");
correctionMagXYSpy.mockReturnValue(<div>CorrectionMagXY</div>);

const correctionRotationSpy = vi.spyOn(
	CorrectionRotation,
	"CorrectionRotation",
);
correctionRotationSpy.mockReturnValue(<div>CorrectionRotation</div>);

const digitalABCCSpy = vi.spyOn(DigitalABCC, "DigitalABCC");
digitalABCCSpy.mockReturnValue(<div>DigitalABCC</div>);

describe("CorrectionParam", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("全ての子コンポーネントが正しく描画されること", () => {
		// Arrange: セットアップ

		// Act: コンポーネントを描画
		render(<CorrectionParam />);

		// Assert: 各コンポーネントが1回ずつレンダリングされることを検証
		expect(correctionMagXYSpy).toHaveBeenCalledTimes(1);
		expect(correctionRotationSpy).toHaveBeenCalledTimes(1);
		expect(digitalABCCSpy).toHaveBeenCalledTimes(1);
	});
});
