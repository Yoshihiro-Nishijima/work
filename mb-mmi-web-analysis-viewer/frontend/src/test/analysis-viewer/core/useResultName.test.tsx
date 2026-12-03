import { act, cleanup, renderHook } from "@testing-library/react";
import { Provider, createStore } from "jotai";
import type { PropsWithChildren } from "react";
import { afterEach, describe, expect, test } from "vitest";

import { useResultName } from "~/features/misc/hooks/useResultName";
import { useAnalysisResultName } from "~/features/analysis-viewer/core/hooks/useResultName";

afterEach(() => {
	cleanup();
});

describe("Analysis Viewer Result state", () => {
	test("Analysis Viewer Result名を変更してもIntegrated Viewerのatomに反映しない", () => {
		const store = createStore();
		const wrapper = ({ children }: PropsWithChildren): JSX.Element => (
			<Provider store={store}>{children}</Provider>
		);
		const { result: analysisResult } = renderHook(
			() => useAnalysisResultName(),
			{ wrapper },
		);
		const { result: integratedResult } = renderHook(() => useResultName(), {
			wrapper,
		});

		act(() => {
			analysisResult.current.setResultName("analysis-result");
		});

		expect(analysisResult.current.resultName).toBe("analysis-result");
		expect(integratedResult.current.resultName).toBe("");
	});
});
