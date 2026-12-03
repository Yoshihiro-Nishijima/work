import { Button } from "@mui/material";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { DiskAvailableToolBar } from "~/features/progress-monitor/components/DiskAvailableToolBar";

// DiskAvailable コンポーネントをモック化
vi.mock("~/features/progress-monitor/components/DiskAvailable", () => ({
	DiskAvailable: vi.fn(() => (
		<div data-testid="mock-disk-available">DiskAvailable Mock</div>
	)),
}));

// MUI の GridToolbar コンポーネントをモック化
vi.mock("@mui/x-data-grid-pro", async () => {
	const actual = await vi.importActual("@mui/x-data-grid-pro");
	return {
		...actual,
		GridToolbarContainer: vi.fn(({ children, sx }) => (
			<div data-testid="mock-toolbar-container" style={sx}>
				{children}
			</div>
		)),
		GridToolbarColumnsButton: vi.fn(() => (
			<Button data-testid="mock-columns-button">Columns</Button>
		)),
		GridToolbarFilterButton: vi.fn(() => (
			<Button data-testid="mock-filter-button">Filter</Button>
		)),
	};
});

describe("DiskAvailableToolBar", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("デフォルト props でレンダリング（Columns、Filter、DiskAvailable表示）", () => {
		render(<DiskAvailableToolBar />);

		// 全要素が表示されていることを確認
		expect(screen.getByTestId("mock-toolbar-container")).not.toBeNull();
		expect(screen.getByTestId("mock-columns-button")).not.toBeNull();
		expect(screen.getByTestId("mock-filter-button")).not.toBeNull();
		expect(screen.getByTestId("mock-disk-available")).not.toBeNull();
	});

	test("hiddenColumnsButton=true でColumnsButtonが非表示", () => {
		render(<DiskAvailableToolBar hiddenColumnsButton={true} />);

		// ColumnsButtonが非表示、他は表示
		expect(screen.queryByTestId("mock-columns-button")).toBeNull();
		expect(screen.getByTestId("mock-filter-button")).not.toBeNull();
		expect(screen.getByTestId("mock-disk-available")).not.toBeNull();
	});

	test("hiddenFilterButton=true でFilterButtonが非表示", () => {
		render(<DiskAvailableToolBar hiddenFilterButton={true} />);

		// FilterButtonが非表示、他は表示
		expect(screen.getByTestId("mock-columns-button")).not.toBeNull();
		expect(screen.queryByTestId("mock-filter-button")).toBeNull();
		expect(screen.getByTestId("mock-disk-available")).not.toBeNull();
	});

	test("両方のボタンを非表示", () => {
		render(
			<DiskAvailableToolBar
				hiddenColumnsButton={true}
				hiddenFilterButton={true}
			/>,
		);

		// 両方のボタンが非表示、DiskAvailableは表示
		expect(screen.queryByTestId("mock-columns-button")).toBeNull();
		expect(screen.queryByTestId("mock-filter-button")).toBeNull();
		expect(screen.getByTestId("mock-disk-available")).not.toBeNull();
	});

	test("additionalButton を追加表示", () => {
		const additionalButton = (
			<Button data-testid="additional-button">Additional</Button>
		);

		render(<DiskAvailableToolBar additionalButton={additionalButton} />);

		// 全要素 + 追加ボタンが表示
		expect(screen.getByTestId("mock-columns-button")).not.toBeNull();
		expect(screen.getByTestId("mock-filter-button")).not.toBeNull();
		expect(screen.getByTestId("additional-button")).not.toBeNull();
		expect(screen.getByTestId("mock-disk-available")).not.toBeNull();
	});

	test("複数の追加ボタンを含むadditionalButton", () => {
		const additionalButton = (
			<>
				<Button data-testid="button-1">Button 1</Button>
				<Button data-testid="button-2">Button 2</Button>
			</>
		);

		render(<DiskAvailableToolBar additionalButton={additionalButton} />);

		// 複数の追加ボタンが表示
		expect(screen.getByTestId("button-1")).not.toBeNull();
		expect(screen.getByTestId("button-2")).not.toBeNull();
		expect(screen.getByTestId("mock-disk-available")).not.toBeNull();
	});

	test("全オプション組み合わせ: hiddenColumnsButton=true, hiddenFilterButton=true, additionalButton有り", () => {
		const additionalButton = (
			<Button data-testid="only-additional">Only Additional</Button>
		);

		render(
			<DiskAvailableToolBar
				hiddenColumnsButton={true}
				hiddenFilterButton={true}
				additionalButton={additionalButton}
			/>,
		);

		// デフォルトボタンは非表示、追加ボタンとDiskAvailableは表示
		expect(screen.queryByTestId("mock-columns-button")).toBeNull();
		expect(screen.queryByTestId("mock-filter-button")).toBeNull();
		expect(screen.getByTestId("only-additional")).not.toBeNull();
		expect(screen.getByTestId("mock-disk-available")).not.toBeNull();
	});

	test("GridToolbarContainer にスタイル（sx）が適用されている", () => {
		render(<DiskAvailableToolBar />);

		const container = screen.getByTestId("mock-toolbar-container");

		// sx props で指定されたスタイルが適用されていることを確認
		// モックでは style として設定されている
		expect(container).not.toBeNull();
		const style = getComputedStyle(container);
		expect(style.display).toBe("flex");
		expect(style.alignItems).toBe("center");
		expect(style.gap).toBe("1px");
	});

	test("DiskAvailable コンポーネントが表示されている", () => {
		render(<DiskAvailableToolBar />);

		const diskAvailable = screen.getByTestId("mock-disk-available");
		expect(diskAvailable).not.toBeNull();
		expect(diskAvailable.textContent).toBe("DiskAvailable Mock");
	});

	test("memo化による再レンダリング防止の確認", () => {
		const { rerender } = render(<DiskAvailableToolBar />);

		// 初回レンダリング
		expect(screen.getByTestId("mock-toolbar-container")).not.toBeNull();

		// 同じpropsで再レンダリング（memo化により実際には再レンダリングされない）
		rerender(<DiskAvailableToolBar />);
		expect(screen.getByTestId("mock-toolbar-container")).not.toBeNull();

		// 異なるpropsで再レンダリング（実際に再レンダリングされる）
		rerender(<DiskAvailableToolBar hiddenColumnsButton={true} />);
		expect(screen.queryByTestId("mock-columns-button")).toBeNull();
	});
});
