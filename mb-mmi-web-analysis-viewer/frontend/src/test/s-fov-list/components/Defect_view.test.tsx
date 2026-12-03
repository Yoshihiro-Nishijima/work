import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as useResultName from "~/features/misc/hooks/useResultName";
import type { ResultsRecord } from "~/features/misc/types";
import { Defect } from "~/features/s-fov-list/components/Defect";

describe("Defect コンポーネント", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("正常な欠陥情報が表示されること", () => {
		// Arrange: テストデータの準備
		const resultsRecord: ResultsRecord = {
			toolData: "toolData",
			class: "",
			defectCount: 111,
			defectDensity: 22.2,
		};
		const useResultsRecordSpy = vi.spyOn(useResultName, "useResultsRecord");
		useResultsRecordSpy.mockReturnValue({
			resultsRecord,
			refreshResultsRecord: vi.fn(),
		});

		// Act: コンポーネントのレンダリング
		render(<Defect />);

		// Assert: 欠陥カウントと密度が正しく表示されること
		expect(screen.getByText("Defect Count:111")).toBeTruthy();
		expect(screen.getByText("Defect Density:22.2 / mm²")).toBeTruthy();
		expect(useResultsRecordSpy).toHaveBeenCalledTimes(1);
	});
});
