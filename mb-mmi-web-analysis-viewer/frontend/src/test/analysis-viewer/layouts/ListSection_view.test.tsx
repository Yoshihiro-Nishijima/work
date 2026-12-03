import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

const sfovHarness = vi.hoisted(() => ({ mountCount: 0, unmountCount: 0 }));

vi.mock("~/features/analysis-viewer/s-fov-list/components/SFovDataGrid", () => {
	const React = require("react");
	return {
		SFovDataGrid: () => {
			React.useEffect(() => {
				sfovHarness.mountCount += 1;
				return () => {
					sfovHarness.unmountCount += 1;
				};
			}, []);
			return React.createElement("div", { "data-testid": "sfov-grid" });
		},
	};
});

import { ListSection } from "~/features/analysis-viewer/layouts/ListSection";

describe("Analysis Viewer ListSection", () => {
	afterEach(() => {
		cleanup();
		sfovHarness.mountCount = 0;
		sfovHarness.unmountCount = 0;
	});

	test("Defect一覧移設後もsFOV一覧タブとComponentを維持する", () => {
		render(<ListSection />);

		expect(screen.getByRole("tab", { name: "s FOV" })).toBeTruthy();
		expect(screen.queryByRole("tab", { name: "Defect" })).toBeNull();
		expect(screen.getByTestId("sfov-grid")).toBeTruthy();
		expect(sfovHarness.mountCount).toBe(1);
		expect(sfovHarness.unmountCount).toBe(0);
	});
});
