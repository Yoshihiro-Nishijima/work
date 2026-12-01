import { cleanup, render, screen } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import { StyledTable } from "~/components/elements";

const dataList = [
	{ item: "Execution Date", value: 1668580200 },
	{ item: "JobType", value: "Matching" },
	{ item: "Process Time", value: "0:20:22" },
	{ item: "Images", value: 49500 },
	{ item: "Class", value: "Test-training0101" },
	{ item: "IDW", value: "STD_Ver2_W000" },
	{ item: "IDP", value: "inspection_withMMI" },
	{ item: "Recipe", value: "Recipe001-10kv-40ns" },
	{ item: "Comment", value: "model_comment" },
	{ item: "Result Name", value: "Unique001_matching" },
];

describe("StyledTable Render確認", () => {
	afterEach(() => {
		cleanup();
	});
	afterAll(() => {
		cleanup();
		vi.restoreAllMocks();
	});

	test("StyledTable 描画確認: 全てのデータが表示されること", () => {
		render(<StyledTable dataList={dataList} />);

		// 各項目名が表示されていることを確認
		expect(screen.queryByText("Execution Date")).not.toBeNull();
		expect(screen.queryByText("JobType")).not.toBeNull();
		expect(screen.queryByText("Process Time")).not.toBeNull();
		expect(screen.queryByText("Images")).not.toBeNull();
		expect(screen.queryByText("Class")).not.toBeNull();

		// 各値が表示されていることを確認
		expect(screen.queryByText("1668580200")).not.toBeNull();
		expect(screen.queryByText("Matching")).not.toBeNull();
		expect(screen.queryByText("0:20:22")).not.toBeNull();
		expect(screen.queryByText("49500")).not.toBeNull();
		expect(screen.queryByText("Test-training0101")).not.toBeNull();
	});

	test("StyledTable 空のデータリストで描画確認", () => {
		const { container } = render(<StyledTable dataList={[]} />);

		// テーブルは存在するが行がないことを確認
		const table = container.querySelector("table");
		expect(table).not.toBeNull();

		const rows = container.querySelectorAll("tbody tr");
		expect(rows.length).toBe(0);
	});

	test("StyledTable カスタムプロパティで描画確認", () => {
		const customDataList = [{ item: "Test Item", value: "Test Value" }];

		render(
			<StyledTable
				dataList={customDataList}
				rowHeight={30}
				padding="10px 20px"
				fontSize="1rem"
			/>,
		);

		expect(screen.queryByText("Test Item")).not.toBeNull();
		expect(screen.queryByText("Test Value")).not.toBeNull();
	});
});
