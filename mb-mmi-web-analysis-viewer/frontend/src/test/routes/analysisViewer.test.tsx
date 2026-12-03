import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

vi.mock("~/features/users/hooks/useLoginedUser", () => ({
	useLoginedUser: () => ({ loginedUser: {}, setLoginedUser: vi.fn() }),
}));

vi.mock("~/features/analysis-viewer/layouts/AnalysisViewer", () => ({
	default: () => <div>Analysis Viewer Route</div>,
}));

import {
	ANALYSIS_VIEWER_PATH,
	DOMAIN_HOST,
	getAnalysisViewerURL,
} from "~/config";
import { AppRoutes } from "~/routes";

afterEach(() => {
	cleanup();
});

describe("Analysis Viewer route", () => {
	test("専用URLでAnalysis Viewerページを表示する", async () => {
		Object.defineProperty(window, "location", {
			value: { pathname: `${ANALYSIS_VIEWER_PATH}/sample-result` },
			writable: true,
		});

		render(<AppRoutes />);

		expect(await screen.findByText("Analysis Viewer Route")).toBeTruthy();
		expect(getAnalysisViewerURL("sample-result")).toBe(
			`${DOMAIN_HOST}${ANALYSIS_VIEWER_PATH}/sample-result`,
		);
	});
});
