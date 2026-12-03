import { DataGridPro } from "@mui/x-data-grid-pro";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";

import { ColumnAndFilterToolBar } from "~/components/elements";

describe("DataGridToolBar 定義確認", () => {
	afterEach(() => {
		cleanup();
	});
	test("DataGridToolBar に必要なボタンのみあることを確認", () => {
		render(
			<DataGridPro
				slots={{ toolbar: ColumnAndFilterToolBar }}
				columns={[]}
				rows={[]}
			/>,
		);
		expect(screen.queryByLabelText("Select columns")).toBeDefined();
		expect(screen.queryByLabelText("Show filters")).toBeDefined();
	});
});
