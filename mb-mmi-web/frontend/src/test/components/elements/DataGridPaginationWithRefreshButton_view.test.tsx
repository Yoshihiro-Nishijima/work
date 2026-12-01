import { DataGridPro } from "@mui/x-data-grid-pro";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import { DataGridPaginationWithRefreshButton } from "~/components/elements";

const handleClickRefresh = vi.fn();

describe("DataGridPaginationWithRefreshButton 定義確認", () => {
	afterEach(() => {
		cleanup();
	});

	test("DataGridPaginationWithRefreshButton enableGridPaginationがtrueの場合", () => {
		const { container } = render(
			<DataGridPro
				columns={[{ field: "id", headerName: "ID" }]}
				rows={[{ id: 1 }]}
				slots={{
					footer: () => (
						<DataGridPaginationWithRefreshButton
							handleClickRefresh={handleClickRefresh}
							enableGridPagination={true}
						/>
					),
				}}
			/>,
		);

		expect(
			container.querySelector('svg[data-testid="RefreshOutlinedIcon"]'),
		).not.toBeNull();
		expect(container.querySelector(".MuiTablePagination-root")).not.toBeNull();
	});

	test("DataGridPaginationWithRefreshButton enableGridPaginationがfalseの場合", () => {
		const { container } = render(
			<DataGridPro
				columns={[{ field: "id", headerName: "ID" }]}
				rows={[{ id: 1 }]}
				slots={{
					footer: () => (
						<DataGridPaginationWithRefreshButton
							handleClickRefresh={handleClickRefresh}
							enableGridPagination={false}
						/>
					),
				}}
			/>,
		);

		expect(
			container.querySelector('svg[data-testid="RefreshOutlinedIcon"]'),
		).not.toBeNull();
		expect(container.querySelector(".MuiTablePagination-root")).toBeNull();
	});

	test("DataGridPaginationWithRefreshButton リフレッシュボタンをクリックした場合", async () => {
		const user = userEvent.setup();

		render(
			<DataGridPro
				disableColumnMenu
				columns={[{ field: "id", headerName: "ID", sortable: false }]}
				rows={[{ id: 1 }]}
				slots={{
					footer: () => (
						<DataGridPaginationWithRefreshButton
							handleClickRefresh={handleClickRefresh}
							enableGridPagination={false}
						/>
					),
				}}
			/>,
		);

		await user.click(screen.getByRole("button"));
		expect(handleClickRefresh).toHaveBeenCalledTimes(1);
	});
});