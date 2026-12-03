import type { SvgIconProps } from "@mui/material";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

vi.mock("@mui/icons-material/Done", () => ({
	default: (props: SvgIconProps) =>
		require("react").createElement("span", {
			"data-testid": "DoneIcon",
			"data-titleaccess": props.titleAccess,
		}),
}));

vi.mock("@mui/icons-material/Edit", () => ({
	default: (props: SvgIconProps) =>
		require("react").createElement("span", {
			"data-testid": "EditIcon",
			"data-titleaccess": props.titleAccess,
		}),
}));

vi.mock("@mui/icons-material/DeleteOutlined", () => ({
	default: (props: SvgIconProps) =>
		require("react").createElement("span", {
			"data-testid": "DeleteIcon",
			"data-titleaccess": props.titleAccess,
		}),
}));

vi.mock("@mui/icons-material/CancelOutlined", () => ({
	default: (props: SvgIconProps) =>
		require("react").createElement("span", {
			"data-testid": "CancelIcon",
			"data-titleaccess": props.titleAccess,
		}),
}));

const namespace = "UploadDestinationGrid_view.test";

vi.mock("@mui/x-data-grid-pro", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@mui/x-data-grid-pro")>();
	const dataGridProHandle = defineComponentCapture<
		React.ComponentProps<typeof actual.DataGridPro>
	>("DataGridPro", {
		namespace: "UploadDestinationGrid_view.test",
	});
	registerToGlobalRegistry(dataGridProHandle);
	const gridColumnMenuHandle = defineComponentCapture<
		React.ComponentProps<typeof actual.GridColumnMenu>
	>("GridColumnMenu", {
		namespace: "UploadDestinationGrid_view.test",
	});
	registerToGlobalRegistry(gridColumnMenuHandle);

	const DataGridProWrapped = (
		props: React.ComponentProps<typeof actual.DataGridPro>,
	) => {
		dataGridProHandle.comp(props);
		return <actual.DataGridPro {...props} />;
	};

	return {
		...actual,
		DataGridPro: DataGridProWrapped,
		GridColumnMenu: gridColumnMenuHandle.comp,
	};
});

import type {
	DataGridPro,
	GridPreProcessEditCellProps,
} from "@mui/x-data-grid-pro";
import * as FilteredTextEditCell from "~/components/elements/FilteredTextEditCell";
import * as layoutsModule from "~/components/layouts";
import { DISABLE_VIRTULIZATION } from "~/config";
import * as EditToolbar from "~/features/upload-config/components/EditToolbar";
import {
	MAX_DESTINATION_NUM,
	UploadDestinationGrid,
} from "~/features/upload-config/components/UploadDestinationGrid";
import * as hooksModule from "~/features/upload-config/hooks";
import type { ServerRow } from "~/features/upload-config/types";
import { assertDataGridColumns } from "~/utils/testDataGridColumns";

const EditToolbarSpy = vi.spyOn(EditToolbar, "EditToolbar");
EditToolbarSpy.mockImplementation((props) => (
	<div
		data-testid="edit-toolbar"
		data-disabled={String(Boolean(props.disabled))}
	>
		EditToolbar
	</div>
));
const FilteredTextEditCellSpy = vi.spyOn(
	FilteredTextEditCell,
	"FilteredTextEditCell",
);
FilteredTextEditCellSpy.mockReturnValue(() => (
	<div data-testid="edit-cell">FilteredTextEditCell</div>
));
const isIPv4Spy = vi.spyOn(hooksModule, "isIPv4");
const isUnixPathSpy = vi.spyOn(hooksModule, "isUnixPath");
const isWindowsPathSpy = vi.spyOn(hooksModule, "isWindowsPath");
isIPv4Spy.mockReturnValue(true);
isUnixPathSpy.mockReturnValue(true);
isWindowsPathSpy.mockReturnValue(false);
const setRows = vi.fn();
const FieldsetSpy = vi.spyOn(layoutsModule, "Fieldset");

const getDataRowByName = (name: string): HTMLElement => {
	const rows = screen.getAllByRole("row");
	const targetRow = rows.find((row) => row.textContent?.includes(name));
	if (targetRow == null) {
		throw new Error(`Row not found: ${name}`);
	}
	return targetRow;
};

/**
 * テストデータ生成
 * @param count
 * @returns
 */
function generateTestDataList(count: number): ServerRow[] {
	const datalist: ServerRow[] = [];
	for (let i = 1; i <= count; i++) {
		datalist.push({
			id: `id${i}`,
			name: `test${i}`,
			address: `192.168.0.${i}`,
			dir: `/tmp/testDir${i}`,
			isNew: true,
		});
	}
	return datalist;
}

const assertBaseGrid = (): void => {
	expect(FieldsetSpy).toHaveBeenCalledWith(
		expect.objectContaining({
			legend: "Destination",
		}),
		{},
	);

	assertDataGridColumns(screen, [
		{ field: "name", headerText: "Name" },
		{ field: "address", headerText: "IP Address" },
		{ field: "dir", headerText: "Directory" },
		{ field: "actions", headerText: "Actions" },
	]);
	expect(FilteredTextEditCellSpy).toHaveBeenNthCalledWith(
		1,
		hooksModule.ALLOWED_SERVER_NAME_CHAR_REGEX,
		63,
	);
	expect(FilteredTextEditCellSpy).toHaveBeenNthCalledWith(
		2,
		hooksModule.ALLOWED_IPV4_CHAR_REGEX,
		15,
	);
	expect(FilteredTextEditCellSpy).toHaveBeenNthCalledWith(
		3,
		hooksModule.ALLOWED_PATH_CHAR_REGEX,
		260,
	);

	const DataGridProProps = getFromGlobalRegistry(
		"DataGridPro",
		namespace,
	)?.getLast() as React.ComponentProps<typeof DataGridPro> | undefined;
	expect(DataGridProProps).toMatchObject(
		expect.objectContaining({
			editMode: "row",
			disableVirtualization: DISABLE_VIRTULIZATION,
			hideFooter: true,
			sx: {
				"& .MuiDataGrid-cell:has(.Mui-error)": {
					backgroundColor: "error.main",
				},
			},
		}),
	);
	const columnMenu = DataGridProProps?.slots?.columnMenu as
		| React.ComponentType<Record<string, unknown>>
		| undefined;

	const gridColumnMenu = getFromGlobalRegistry("GridColumnMenu", namespace);
	const columnMenuProps = {} as Record<string, unknown>;

	expect(columnMenu).not.toBeUndefined();
	if (columnMenu) {
		const ColumnMenuComponent = columnMenu;
		render(<ColumnMenuComponent {...columnMenuProps} />);
	}

	expect(gridColumnMenu?.getCaptured()).toHaveLength(1);
	expect(gridColumnMenu?.getLast()).toEqual(
		expect.objectContaining({
			slots: {
				columnMenuColumnsItem: null,
				columnMenuPinningItem: null,
			},
		}),
	);
};

describe("UploadDestinationGrid", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		isIPv4Spy.mockReset();
		isWindowsPathSpy.mockReset();
		isUnixPathSpy.mockReset();
		resetGlobalCaptureRegistry(namespace);
	});
	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	test("データ件数がMAX_DESTINATION_NUMの場合", async () => {
		// Arrange
		isIPv4Spy.mockReturnValue(true);
		isWindowsPathSpy.mockReturnValue(true);
		isUnixPathSpy.mockReturnValue(false);

		// Act
		render(
			<UploadDestinationGrid
				rows={generateTestDataList(MAX_DESTINATION_NUM)}
				setRows={setRows}
			/>,
		);

		// Assert: 20件表示されていることを確認
		for (let i = 1; i <= MAX_DESTINATION_NUM; i += 1) {
			expect(screen.queryByText(`test${i}`)).not.toBeNull();
			expect(screen.queryByText(`192.168.0.${i}`)).not.toBeNull();
			expect(screen.queryByText(`/tmp/testDir${i}`)).not.toBeNull();
		}
		expect(screen.queryByText(`test${MAX_DESTINATION_NUM + 1}`)).toBeNull();
		expect(
			screen.queryByText(`192.168.0.${MAX_DESTINATION_NUM + 1}`),
		).toBeNull();
		expect(
			screen.queryByText(`/tmp/testDir${MAX_DESTINATION_NUM + 1}`),
		).toBeNull();

		// Assert: EditToolbarの追加ボタンがdisabledになっていることを確認
		expect(EditToolbarSpy).toHaveBeenCalledWith(
			expect.objectContaining({
				setRows: setRows,
				disabled: true,
			}),
			{},
		);

		assertBaseGrid();
	});

	test("データ件数が1件の場合", () => {
		// Arrange
		isIPv4Spy.mockReturnValue(true);
		isWindowsPathSpy.mockReturnValue(true);
		isUnixPathSpy.mockReturnValue(false);

		// Act
		render(
			<UploadDestinationGrid
				rows={generateTestDataList(1)}
				setRows={setRows}
			/>,
		);

		// Assert
		expect(screen.queryByText("test1")).not.toBeNull();
		expect(screen.queryByText("192.168.0.1")).not.toBeNull();
		expect(screen.queryByText("/tmp/testDir1")).not.toBeNull();

		expect(screen.queryByText("test2")).toBeNull();
		expect(screen.queryByText("192.168.0.2")).toBeNull();
		expect(screen.queryByText("/tmp/testDir2")).toBeNull();

		// Assert: EditToolbarの追加ボタンがdisabledになっていないことを確認
		expect(EditToolbarSpy).toHaveBeenCalledWith(
			expect.objectContaining({
				setRows: setRows,
				disabled: false,
			}),
			{},
		);

		assertBaseGrid();
	});

	test("params.props.valueが空値の場合", () => {
		// Arrange
		isIPv4Spy.mockReturnValue(true);
		isWindowsPathSpy.mockReturnValue(true);
		isUnixPathSpy.mockReturnValue(false);

		render(
			<UploadDestinationGrid
				rows={generateTestDataList(1)}
				setRows={setRows}
			/>,
		);

		const DataGridProProps = getFromGlobalRegistry(
			"DataGridPro",
			namespace,
		)?.getLast() as React.ComponentProps<typeof DataGridPro> | undefined;

		const columns = DataGridProProps?.columns;
		const nameColumn = columns?.find((column) => column.field === "name");
		const addressColumn = columns?.find((column) => column.field === "address");
		const dirColumn = columns?.find((column) => column.field === "dir");

		const baseParams: GridPreProcessEditCellProps<string> = {
			id: "id1",
			row: {
				id: "id1",
			},
			props: {
				value: "",
			},
		};

		const nameResult = nameColumn?.preProcessEditCellProps?.(baseParams);
		const addressResult = addressColumn?.preProcessEditCellProps?.(baseParams);
		const dirResult = dirColumn?.preProcessEditCellProps?.(baseParams);

		expect(nameResult).toMatchObject({ error: true });
		expect(addressResult).toMatchObject({ error: true });
		expect(dirResult).toMatchObject({ error: true });
	});

	test("name列の値が空文字でなく、他の行と重複がある場合", () => {
		// Arrange
		isIPv4Spy.mockReturnValue(true);
		isWindowsPathSpy.mockReturnValue(true);
		isUnixPathSpy.mockReturnValue(false);
		const rows = generateTestDataList(2);
		rows[1].name = "test1";

		render(<UploadDestinationGrid rows={rows} setRows={setRows} />);

		const DataGridProProps = getFromGlobalRegistry(
			"DataGridPro",
			namespace,
		)?.getLast() as React.ComponentProps<typeof DataGridPro> | undefined;

		const nameColumn = DataGridProProps?.columns.find(
			(column) => column.field === "name",
		);

		const params: GridPreProcessEditCellProps<string> = {
			id: "id2",
			row: {
				id: "id2",
			},
			props: {
				value: "test1",
			},
		};

		const result = nameColumn?.preProcessEditCellProps?.(params);

		// Assert
		expect(result).toMatchObject({ error: true });
	});

	test("name列の値が空文字でなく、他の行と重複がない場合", () => {
		// Arrange
		isIPv4Spy.mockReturnValue(true);
		isWindowsPathSpy.mockReturnValue(true);
		isUnixPathSpy.mockReturnValue(false);
		const rows = generateTestDataList(2);

		render(<UploadDestinationGrid rows={rows} setRows={setRows} />);

		const DataGridProProps = getFromGlobalRegistry(
			"DataGridPro",
			namespace,
		)?.getLast() as React.ComponentProps<typeof DataGridPro> | undefined;

		const nameColumn = DataGridProProps?.columns.find(
			(column) => column.field === "name",
		);

		const params: GridPreProcessEditCellProps<string> = {
			id: "id2",
			row: {
				id: "id2",
			},
			props: {
				value: "test2",
			},
		};

		const result = nameColumn?.preProcessEditCellProps?.(params);

		// Assert
		expect(result).toMatchObject({ error: false });
	});

	test("address列の値が空文字でなく、IPv4アドレスでない場合", () => {
		// Arrange
		isIPv4Spy.mockReturnValue(false);
		isWindowsPathSpy.mockReturnValue(true);
		isUnixPathSpy.mockReturnValue(false);
		render(
			<UploadDestinationGrid
				rows={generateTestDataList(1)}
				setRows={setRows}
			/>,
		);

		const DataGridProProps = getFromGlobalRegistry(
			"DataGridPro",
			namespace,
		)?.getLast() as React.ComponentProps<typeof DataGridPro> | undefined;

		const addressColumn = DataGridProProps?.columns.find(
			(column) => column.field === "address",
		);

		const params: GridPreProcessEditCellProps<string> = {
			id: "id1",
			row: {
				id: "id1",
			},
			props: {
				value: "192.168.0.1",
			},
		};

		const result = addressColumn?.preProcessEditCellProps?.(params);

		// Assert
		expect(result).toMatchObject({ error: true });
	});

	test("address列の値が空文字でなく、IPv4アドレスである場合", () => {
		// Arrange
		isIPv4Spy.mockReturnValue(true);
		isWindowsPathSpy.mockReturnValue(true);
		isUnixPathSpy.mockReturnValue(false);
		render(
			<UploadDestinationGrid
				rows={generateTestDataList(1)}
				setRows={setRows}
			/>,
		);

		const DataGridProProps = getFromGlobalRegistry(
			"DataGridPro",
			namespace,
		)?.getLast() as React.ComponentProps<typeof DataGridPro> | undefined;

		const addressColumn = DataGridProProps?.columns.find(
			(column) => column.field === "address",
		);

		const params: GridPreProcessEditCellProps<string> = {
			id: "id1",
			row: {
				id: "id1",
			},
			props: {
				value: "192.168.0.1",
			},
		};

		const result = addressColumn?.preProcessEditCellProps?.(params);

		// Assert
		expect(result).toMatchObject({ error: false });
	});

	test("dir列の値が空文字でなく、WindowsパスでもUnixパスでもない場合", () => {
		// Arrange
		isIPv4Spy.mockReturnValue(true);
		isWindowsPathSpy.mockReturnValue(false);
		isUnixPathSpy.mockReturnValue(false);
		render(
			<UploadDestinationGrid
				rows={generateTestDataList(1)}
				setRows={setRows}
			/>,
		);

		const DataGridProProps = getFromGlobalRegistry(
			"DataGridPro",
			namespace,
		)?.getLast() as React.ComponentProps<typeof DataGridPro> | undefined;

		const dirColumn = DataGridProProps?.columns.find(
			(column) => column.field === "dir",
		);

		const params: GridPreProcessEditCellProps<string> = {
			id: "id1",
			row: {
				id: "id1",
			},
			props: {
				value: "/tmp/testDir1",
			},
		};

		const result = dirColumn?.preProcessEditCellProps?.(params);

		// Assert
		expect(result).toMatchObject({ error: true });
	});

	test("dir列の値が空文字でなく、Windowsパスである場合", () => {
		// Arrange
		isIPv4Spy.mockReturnValue(true);
		isWindowsPathSpy.mockReturnValue(true);
		isUnixPathSpy.mockReturnValue(false);
		render(
			<UploadDestinationGrid
				rows={generateTestDataList(1)}
				setRows={setRows}
			/>,
		);

		const DataGridProProps = getFromGlobalRegistry(
			"DataGridPro",
			namespace,
		)?.getLast() as React.ComponentProps<typeof DataGridPro> | undefined;

		const dirColumn = DataGridProProps?.columns.find(
			(column) => column.field === "dir",
		);

		const params: GridPreProcessEditCellProps<string> = {
			id: "id1",
			row: {
				id: "id1",
			},
			props: {
				value: "/tmp/testDir1",
			},
		};

		const result = dirColumn?.preProcessEditCellProps?.(params);

		// Assert
		expect(result).toMatchObject({ error: false });
	});

	test("dir列の値が空文字でなく、Unixパスである場合", () => {
		// Arrange
		isIPv4Spy.mockReturnValue(true);
		isWindowsPathSpy.mockReturnValue(false);
		isUnixPathSpy.mockReturnValue(true);
		render(
			<UploadDestinationGrid
				rows={generateTestDataList(1)}
				setRows={setRows}
			/>,
		);

		const DataGridProProps = getFromGlobalRegistry(
			"DataGridPro",
			namespace,
		)?.getLast() as React.ComponentProps<typeof DataGridPro> | undefined;

		const dirColumn = DataGridProProps?.columns.find(
			(column) => column.field === "dir",
		);

		const params: GridPreProcessEditCellProps<string> = {
			id: "id1",
			row: {
				id: "id1",
			},
			props: {
				value: "/tmp/testDir1",
			},
		};

		const result = dirColumn?.preProcessEditCellProps?.(params);

		// Assert
		expect(result).toMatchObject({ error: false });
	});

	test("編集ボタンをクリックした場合", async () => {
		// Arrange
		const user = userEvent.setup();
		isIPv4Spy.mockReturnValue(true);
		isWindowsPathSpy.mockReturnValue(true);
		isUnixPathSpy.mockReturnValue(false);

		// Act
		render(
			<UploadDestinationGrid
				rows={generateTestDataList(2)}
				setRows={setRows}
			/>,
		);

		const targetRow = getDataRowByName("test1");
		const otherRow = getDataRowByName("test2");

		// Assert: isInEditModeがfalseの状態を確認
		expect(within(targetRow).queryByTestId("DoneIcon")).toBeNull();
		expect(within(targetRow).queryByTestId("CancelIcon")).toBeNull();
		expect(within(targetRow).queryByTestId("EditIcon")).not.toBeNull();
		expect(within(targetRow).queryByTestId("DeleteIcon")).not.toBeNull();

		expect(within(otherRow).queryByTestId("DoneIcon")).toBeNull();
		expect(within(otherRow).queryByTestId("CancelIcon")).toBeNull();
		expect(within(otherRow).queryByTestId("EditIcon")).not.toBeNull();
		expect(within(otherRow).queryByTestId("DeleteIcon")).not.toBeNull();

		// Act: 編集ボタンをクリックして編集モードにする
		const editButton = within(targetRow).getByRole("menuitem", {
			name: "Edit",
		});
		await user.click(editButton);

		// Assert: isInEditModeがtrueの状態を確認
		// Assert: 対象行のActionsCellItemがDone/Cancelに変わること
		expect(within(targetRow).queryByTestId("DoneIcon")).not.toBeNull();
		expect(within(targetRow).queryByTestId("CancelIcon")).not.toBeNull();
		expect(within(targetRow).queryByTestId("EditIcon")).toBeNull();
		expect(within(targetRow).queryByTestId("DeleteIcon")).toBeNull();

		// Assert: 対象行以外のActionsCellItemは変わらないこと
		expect(within(otherRow).queryByTestId("DoneIcon")).toBeNull();
		expect(within(otherRow).queryByTestId("CancelIcon")).toBeNull();
		expect(within(otherRow).queryByTestId("EditIcon")).not.toBeNull();
		expect(within(otherRow).queryByTestId("DeleteIcon")).not.toBeNull();
	});

	test("編集反映ボタンをクリックした場合", async () => {
		// Arrange
		const user = userEvent.setup();
		isIPv4Spy.mockReturnValue(true);
		isWindowsPathSpy.mockReturnValue(true);
		isUnixPathSpy.mockReturnValue(false);

		// Act
		render(
			<UploadDestinationGrid
				rows={generateTestDataList(2)}
				setRows={setRows}
			/>,
		);

		const targetRow = getDataRowByName("test1");
		const otherRow = getDataRowByName("test2");

		// Act: 編集ボタンをクリックして編集モードにする
		const editButtonFirst = within(targetRow).getByRole("menuitem", {
			name: "Edit",
		});
		const editButtonSecond = within(otherRow).getByRole("menuitem", {
			name: "Edit",
		});
		await user.click(editButtonFirst);
		await user.click(editButtonSecond);

		// Assert: isInEditModeがtrueの状態を確認
		expect(within(targetRow).queryByTestId("DoneIcon")).not.toBeNull();
		expect(within(targetRow).queryByTestId("CancelIcon")).not.toBeNull();
		expect(within(targetRow).queryByTestId("EditIcon")).toBeNull();
		expect(within(targetRow).queryByTestId("DeleteIcon")).toBeNull();

		expect(within(otherRow).queryByTestId("DoneIcon")).not.toBeNull();
		expect(within(otherRow).queryByTestId("CancelIcon")).not.toBeNull();
		expect(within(otherRow).queryByTestId("EditIcon")).toBeNull();
		expect(within(otherRow).queryByTestId("DeleteIcon")).toBeNull();

		// Act: 編集反映ボタンをクリック
		const doneButton = within(targetRow).getByRole("menuitem", {
			name: "Done",
		});
		await user.click(doneButton);

		// Assert: 編集モードが解除されてisInEditModeがfalseの状態になる
		// Assert: 対象行のActionsCellItemがEdit/Deleteに変わること
		expect(within(targetRow).queryByTestId("DoneIcon")).toBeNull();
		expect(within(targetRow).queryByTestId("CancelIcon")).toBeNull();
		expect(within(targetRow).queryByTestId("EditIcon")).not.toBeNull();
		expect(within(targetRow).queryByTestId("DeleteIcon")).not.toBeNull();

		// Assert: 対象行以外のActionsCellItemは変わらないこと
		expect(within(otherRow).queryByTestId("DoneIcon")).not.toBeNull();
		expect(within(otherRow).queryByTestId("CancelIcon")).not.toBeNull();
		expect(within(otherRow).queryByTestId("EditIcon")).toBeNull();
		expect(within(otherRow).queryByTestId("DeleteIcon")).toBeNull();
	});

	test("削除ボタンをクリックした場合", async () => {
		// Arrange
		const user = userEvent.setup();
		isIPv4Spy.mockReturnValue(true);
		isWindowsPathSpy.mockReturnValue(true);
		isUnixPathSpy.mockReturnValue(false);

		// Act
		render(
			<UploadDestinationGrid
				rows={generateTestDataList(2)}
				setRows={setRows}
			/>,
		);

		const targetRow = getDataRowByName("test1");

		// Act: 削除ボタンをクリック
		const deleteButton = within(targetRow).getByRole("menuitem", {
			name: "Delete",
		});
		await user.click(deleteButton);

		// Assert: setRowsが呼び出され、対象行が削除された新しい行データが渡されること
		expect(setRows).toHaveBeenCalledWith([
			expect.objectContaining({ id: "id2", name: "test2" }),
		]);
	});

	test("編集破棄ボタンをクリックした結果editedRowがundefinedだった場合", async () => {
		// Arrange
		const user = userEvent.setup();
		isIPv4Spy.mockReturnValue(true);
		isWindowsPathSpy.mockReturnValue(true);
		isUnixPathSpy.mockReturnValue(false);
		const rows = generateTestDataList(1);
		Object.defineProperty(rows, "find", {
			value: () => undefined,
		});

		// Act
		render(<UploadDestinationGrid rows={rows} setRows={setRows} />);

		// Act: 編集ボタンをクリックして編集モードにする
		const editButton = screen.getByRole("menuitem", { name: "Edit" });
		await user.click(editButton);

		// Act: 編集破棄ボタンをクリック
		const cancelButton = screen.getByRole("menuitem", { name: "Cancel" });
		await user.click(cancelButton);

		// Assert: editedRowがundefinedのためsetRowsが呼び出されないことを確認
		expect(setRows).not.toHaveBeenCalled();
	});

	test("編集破棄ボタンをクリックした結果editedRow.isNewがtrueだった場合", async () => {
		// Arrange
		const user = userEvent.setup();
		isIPv4Spy.mockReturnValue(true);
		isWindowsPathSpy.mockReturnValue(true);
		isUnixPathSpy.mockReturnValue(false);

		// Act
		render(
			<UploadDestinationGrid
				rows={generateTestDataList(1)}
				setRows={setRows}
			/>,
		);

		// Act: 編集ボタンをクリックして編集モードにする
		const editButton = screen.getByRole("menuitem", { name: "Edit" });
		await user.click(editButton);

		// Act: 編集破棄ボタンをクリック
		const cancelButton = screen.getByRole("menuitem", { name: "Cancel" });
		await user.click(cancelButton);

		// Assert: editedRow.isNewがtrueのためsetRowsが呼び出されることを確認
		expect(setRows).toHaveBeenCalledWith([]);
	});

	test("編集破棄ボタンをクリックした結果editedRow.isNewがfalseだった場合", async () => {
		// Arrange
		const user = userEvent.setup();
		isIPv4Spy.mockReturnValue(true);
		isWindowsPathSpy.mockReturnValue(true);
		isUnixPathSpy.mockReturnValue(false);
		const rows = generateTestDataList(1);
		rows[0].isNew = false;

		// Act
		render(<UploadDestinationGrid rows={rows} setRows={setRows} />);

		// Act: 編集ボタンをクリックして編集モードにする
		const editButton = screen.getByRole("menuitem", { name: "Edit" });
		await user.click(editButton);

		setRows.mockClear();
		// Act: 編集破棄ボタンをクリック
		const cancelButton = screen.getByRole("menuitem", { name: "Cancel" });
		await user.click(cancelButton);

		// Assert: editedRow.isNewがfalseのためsetRowsが呼び出されないことを確認
		expect(setRows).not.toHaveBeenCalled();
	});

	test("reasonがrowFocusOutの状態でhandleRowEditStopを動作させた場合", async () => {
		// Arrange
		const user = userEvent.setup();
		isIPv4Spy.mockReturnValue(true);
		isWindowsPathSpy.mockReturnValue(true);
		isUnixPathSpy.mockReturnValue(false);

		// Act
		render(
			<UploadDestinationGrid
				rows={generateTestDataList(1)}
				setRows={setRows}
			/>,
		);

		const editButton = screen.getByRole("menuitem", { name: "Edit" });
		await user.click(editButton);

		const editCells = screen.getAllByTestId("edit-cell");
		await user.click(editCells[0]);

		await user.click(document.body);

		// Assert: event.defaultMuiPrevented = trueのため、編集モードが解除されないことを確認
		expect(screen.queryByTestId("DoneIcon")).not.toBeNull();
		expect(screen.queryByTestId("CancelIcon")).not.toBeNull();
		expect(screen.queryByTestId("EditIcon")).toBeNull();
		expect(screen.queryByTestId("DeleteIcon")).toBeNull();
	});

	test("reasonがrowFocusOut以外の状態でhandleRowEditStopを動作させた場合", async () => {
		// Arrange
		const user = userEvent.setup();
		isIPv4Spy.mockReturnValue(true);
		isWindowsPathSpy.mockReturnValue(true);
		isUnixPathSpy.mockReturnValue(false);

		// Act
		render(
			<UploadDestinationGrid
				rows={generateTestDataList(1)}
				setRows={setRows}
			/>,
		);

		const editButton = screen.getByRole("menuitem", { name: "Edit" });
		await user.click(editButton);

		const editCells = screen.getAllByTestId("edit-cell");
		await user.click(editCells[0]);

		await user.keyboard("{Escape}");

		// Assert: event.defaultMuiPrevented = falseのため、編集モードが解除されることを確認
		expect(screen.queryByTestId("DoneIcon")).toBeNull();
		expect(screen.queryByTestId("CancelIcon")).toBeNull();
		expect(screen.queryByTestId("EditIcon")).not.toBeNull();
		expect(screen.queryByTestId("DeleteIcon")).not.toBeNull();
	});

	test("handleRowModesModelChangeを動作させた場合", async () => {
		// Arrange
		const user = userEvent.setup();
		isIPv4Spy.mockReturnValue(true);
		isWindowsPathSpy.mockReturnValue(true);
		isUnixPathSpy.mockReturnValue(false);

		// Act
		render(
			<UploadDestinationGrid
				rows={generateTestDataList(1)}
				setRows={setRows}
			/>,
		);

		// Assert: isInEditModeがfalseの状態を確認
		expect(screen.queryByTestId("DoneIcon")).toBeNull();
		expect(screen.queryByTestId("CancelIcon")).toBeNull();
		expect(screen.queryByTestId("EditIcon")).not.toBeNull();
		expect(screen.queryByTestId("DeleteIcon")).not.toBeNull();

		// Act: セルをダブルクリックして編集モードにする
		await user.dblClick(screen.getByText("test1"));

		// Assert: onRowModesModelChangeにより編集モードへ遷移することを確認
		expect(screen.queryByTestId("DoneIcon")).not.toBeNull();
		expect(screen.queryByTestId("CancelIcon")).not.toBeNull();
		expect(screen.queryByTestId("EditIcon")).toBeNull();
		expect(screen.queryByTestId("DeleteIcon")).toBeNull();
	});
});

