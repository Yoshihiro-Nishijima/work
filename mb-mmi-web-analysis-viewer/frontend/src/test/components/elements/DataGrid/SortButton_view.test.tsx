import type { GridColDef } from "@mui/x-data-grid-pro";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import {
	SortButton,
	sortToolTipText,
} from "~/components/elements/DataGrid/SortButton";
import type { Sort } from "~/components/types/DataGridTypes";

describe("SortButton", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});
	const baseColumns: GridColDef[] = [
		{ field: "defectId", headerName: "ID", sortable: true },
		{ field: "abnormality", headerName: "Abnormality", sortable: true },
		{ field: "hidden", headerName: "Hidden", sortable: false },
	];

	test("初期表示でソート状態が降順になる", () => {
		// Arrange
		const sort: Sort[] = [{ field: "defectId", direction: "desc" }];
		const setSort = vi.fn();

		// Act
		render(<SortButton columns={baseColumns} sort={sort} setSort={setSort} />);

		// Assert
		expect(screen.getByRole("button", { name: "Sort By:ID" })).not.toBeNull();
		const icon = screen.getByTestId("SortIcon");
		expect(icon.getAttribute("style")).toContain("rotate(0deg)");
		expect(screen.queryByText("ID Desc")).toBeNull();
	});

	test("メニュー選択でソート条件が追加される", async () => {
		// Arrange
		const sort: Sort[] = [];
		const setSort = vi.fn();
		const user = userEvent.setup();

		// Act
		render(<SortButton columns={baseColumns} sort={sort} setSort={setSort} />);
		await user.click(screen.getByRole("button", { name: "Sort By:" }));

		// Assert
		expect(screen.queryByText("Hidden Desc")).toBeNull();
		const menuItemElements = screen.getAllByRole("menuitem");
		for (let i = 0; i < menuItemElements.length; i++) {
			const icon = menuItemElements[i].querySelector(
				'[data-testid="SortIcon"]',
			);
			expect(icon).not.toBeNull();
			// ソートアイコン昇順/降順の回転検証
			if (i % 2 === 0) {
				expect(icon?.getAttribute("style")).toContain("rotate(0deg)");
			} else {
				expect(icon?.getAttribute("style")).toContain("rotate(180deg)");
			}
		}
		await user.click(screen.getByText("ID Desc"));
		expect(setSort).toHaveBeenCalledWith([
			{ field: "defectId", direction: "desc" },
		]);
	});

	test("同一フィールドの昇降順切替で更新される", async () => {
		// Arrange
		const sort: Sort[] = [{ field: "defectId", direction: "desc" }];
		const setSort = vi.fn();
		const user = userEvent.setup();

		// Act
		render(<SortButton columns={baseColumns} sort={sort} setSort={setSort} />);
		await user.click(screen.getByRole("button", { name: "Sort By:ID" }));
		await user.click(screen.getByText("ID Asc"));

		// Assert
		expect(setSort).toHaveBeenCalledWith([
			{ field: "defectId", direction: "asc" },
		]);
	});

	test("同一条件を再選択すると削除される", async () => {
		// Arrange
		const sort: Sort[] = [{ field: "defectId", direction: "desc" }];
		const setSort = vi.fn();
		const user = userEvent.setup();

		// Act
		render(<SortButton columns={baseColumns} sort={sort} setSort={setSort} />);
		await user.click(screen.getByRole("button", { name: "Sort By:ID" }));

		// Assert
		const menuItemElements = screen.getAllByRole("menuitem");
		// 選択メニューアイテムチェックアイコン検証
		expect(
			menuItemElements[0].querySelector('[data-testid="CheckIcon"]'),
		).not.toBeNull();
		expect(
			menuItemElements[1].querySelector('[data-testid="CheckIcon"]'),
		).toBeNull();
		for (let i = 2; i < menuItemElements.length; i++) {
			expect(
				menuItemElements[i].querySelector('[data-testid="CheckIcon"]'),
			).toBeNull();
		}
		await user.click(screen.getByText("ID Desc"));

		expect(setSort).toHaveBeenCalledWith([]);
	});
});

describe("sortToolTipText", () => {
	test("columnHeaderSortIconLabelの内容確認", () => {
		// Assert
		expect(sortToolTipText.columnHeaderSortIconLabel).toBe(
			"Sort (use ctrl or shift : multi-sorting)",
		);
	});
});
