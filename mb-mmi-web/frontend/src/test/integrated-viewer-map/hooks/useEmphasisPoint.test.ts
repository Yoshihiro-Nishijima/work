import { act, cleanup, renderHook } from "@testing-library/react";
import { Point } from "pixi.js";
import { afterEach, describe, expect, test } from "vitest";
import { asyncProvider as wrapper } from "~/utils/asyncProviderWrapper";

import {
	DEFAULT_EMPHASIS_POINT,
	useEmphasisPoint,
} from "~/features/integrated-viewer-map/hooks/useEmphasisPoint";

describe("useEmphasisPointProp", () => {
	afterEach(() => {
		cleanup();
	});

	test("useEmphasisPoint emphasisPoint初期値確認", () => {
		const { result } = renderHook(() => useEmphasisPoint(), {
			wrapper,
		});

		expect(result.current.emphasisPoint).toEqual(DEFAULT_EMPHASIS_POINT);
	});

	test("setEmphasisPoint emphasisPointに値をセットする", () => {
		const testEmphasisPoint = new Point(10, 20);

		const { result } = renderHook(() => useEmphasisPoint(), {
			wrapper,
		});

		act(() => {
			result.current.setEmphasisPoint(testEmphasisPoint);
		});

		expect(result.current.emphasisPoint).toEqual(testEmphasisPoint);
	});
});
