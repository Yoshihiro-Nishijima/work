import { cleanup, render } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import { TrainingData } from "~/features/training-param-setting";
import type { ModelDetailItem } from "~/features/training-param-setting/types";

describe("training-param-setting Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	afterAll(() => {
		vi.restoreAllMocks();
	});

	test("表示確認", async () => {
		const dataList: ModelDetailItem[] = [
			{ item: "Execution Date", value: 1668580200 },
			{ item: "JobType", value: "Matching" },
			{ item: "Process Time", value: 1222 },
			{ item: "Images", value: 49500 },
			{ item: "Class", value: "Test-training0101" },
			{ item: "IDW", value: "test-idw" },
			{ item: "IDP", value: "test-idp" },
			{ item: "Recipe", value: "Recipe001-10kv-40ns" },
			{ item: "Comment", value: "test-comment" },
			{ item: "Result Name", value: "ResultName001" },
		];
		const { getByText } = render(<TrainingData dataList={dataList} />);

		// 基本的なラベルと値を検証
		expect(getByText("Execution Date")).toBeTruthy();
		expect(getByText("JobType")).toBeTruthy();
		expect(getByText("Process Time")).toBeTruthy();
		expect(getByText("Images")).toBeTruthy();
		expect(getByText("Class")).toBeTruthy();
		expect(getByText("Recipe")).toBeTruthy();
		expect(getByText("Result Name")).toBeTruthy();
		// 値の一部を検証
		expect(getByText("ResultName001")).toBeTruthy();
	});

	test("表示確認 空データ", async () => {
		const dataList: ModelDetailItem[] = [
			{ item: "Execution Date", value: "" },
			{ item: "JobType", value: "" },
			{ item: "Process Time", value: "" },
			{ item: "Images", value: "" },
			{ item: "Class", value: "" },
			{ item: "IDW", value: "" },
			{ item: "IDP", value: "" },
			{ item: "Recipe", value: "" },
			{ item: "Comment", value: "" },
			{ item: "Result Name", value: "" },
		];
		const { getByText } = render(<TrainingData dataList={dataList} />);

		// 空データの場合、ラベルは存在し値は空文字列でレンダリングされる
		expect(getByText("Execution Date")).toBeTruthy();
		expect(getByText("JobType")).toBeTruthy();
		// 空文字列は getByText では取れないため、ラベルだけの存在を確認
	});
});
