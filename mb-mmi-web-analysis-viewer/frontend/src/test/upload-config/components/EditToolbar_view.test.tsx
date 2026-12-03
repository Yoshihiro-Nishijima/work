import { cleanup, render } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import type { Mock } from "vitest";
import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

// 型定義
type GridRowsProp = Array<Record<string, unknown>>;
type GridRowModesModel = Record<
	string,
	{ mode: string; fieldToFocus?: string }
>;

// インターフェースを先に定義
interface TooltipProps extends Record<string, unknown> {}
interface ButtonProps extends Record<string, unknown> {}
interface GridToolbarContainerProps extends Record<string, unknown> {}

const namespace = "EditToolbar_view.test";

// MUI x-data-grid-pro の GridToolbarContainer をモック
vi.mock("@mui/x-data-grid-pro", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@mui/x-data-grid-pro")>();

	const gridToolbarContainerHandle =
		defineComponentCapture<GridToolbarContainerProps>("GridToolbarContainer", {
			testId: "grid-toolbar-container-mock",
			renderLabel: (props) => {
				const p = props as { children?: React.ReactNode };
				return p.children ?? "GRID_TOOLBAR_CONTAINER";
			},
			namespace: "EditToolbar_view.test",
		});
	registerToGlobalRegistry(gridToolbarContainerHandle);

	return {
		...actual,
		GridToolbarContainer: gridToolbarContainerHandle.comp,
	};
});

// MUI Tooltip と Button をモックし、渡された props を捕捉
vi.mock("@mui/material", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@mui/material")>();

	const tooltipHandle = defineComponentCapture<TooltipProps>("Tooltip", {
		testId: "tooltip-mock",
		renderLabel: (props) => {
			// children を持つ場合はそれをレンダリング
			const p = props as { children?: React.ReactNode };
			return p.children ?? "TOOLTIP";
		},
		namespace: "EditToolbar_view.test",
	});
	const buttonHandle = defineComponentCapture<ButtonProps>("Button", {
		testId: "button-mock",
		renderLabel: (props) => {
			const p = props as {
				children?: React.ReactNode;
				startIcon?: React.ReactNode;
			};
			return (
				<>
					{p.startIcon}
					{p.children ?? "Button"}
				</>
			);
		},
		namespace: "EditToolbar_view.test",
	});
	registerToGlobalRegistry(tooltipHandle);
	registerToGlobalRegistry(buttonHandle);
	return {
		...actual,
		Tooltip: tooltipHandle.comp,
		Button: buttonHandle.comp,
	};
});

vi.mock("@mui/icons-material/Add", () => ({
	default: () =>
		require("react").createElement("span", {
			"data-testid": "AddIcon",
		}),
}));

vi.mock("~/features/upload-config/components/UploadDestinationGrid", () => ({
	MAX_DESTINATION_NUM: 20,
}));

import { EditToolbar } from "~/features/upload-config/components/EditToolbar";
import { MAX_DESTINATION_NUM } from "~/features/upload-config/components/UploadDestinationGrid";
import * as randomId from "~/features/upload-config/hooks";
import type { EditToolbarProps } from "~/features/upload-config/types";

const oldRows: GridRowsProp = [
	{
		id: "1",
		name: "test1",
		ipAddr: "192,168,0,1",
		dir: "/tmp1",
		isNew: false,
	},
];
const oldModel: GridRowModesModel = {
	"1": { mode: "edit", fieldToFocus: "name" },
};

const id = "2";
const setRows = vi.fn(
	(): GridRowsProp => [
		...oldRows,
		{ id, name: "", ipAddr: "", dir: "", isNew: true },
	],
);
const setRowModesModel = vi.fn((): GridRowModesModel => {
	return {
		...oldModel,
		[id]: { mode: "edit", fieldToFocus: "name" },
	};
});

const props: EditToolbarProps = {
	setRows,
	setRowModesModel,
};

const randomIdSpy = vi.spyOn(randomId, "randomId");
const mockRandomID = "abc-123";
randomIdSpy.mockReturnValue(mockRandomID);

describe("EditToolbar", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		resetGlobalCaptureRegistry(namespace);
	});
	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	test("disabledがfalseの場合", () => {
		const { queryByTestId } = render(
			<EditToolbar
				setRows={setRows}
				setRowModesModel={setRowModesModel}
				disabled={false}
			/>,
		);

		const tooltip = getFromGlobalRegistry("Tooltip", namespace);
		const tooltipCaptured = tooltip?.getCaptured() ?? [];
		expect(tooltipCaptured).toHaveLength(1);
		const tooltipProps = tooltipCaptured[0] as Record<string, unknown>;
		expect(tooltipProps.title).toBe(
			`The Max Number of Destination is ${MAX_DESTINATION_NUM}`,
		);

		const button = getFromGlobalRegistry("Button", namespace);
		const buttonCaptured = button?.getCaptured() ?? [];
		expect(buttonCaptured).toHaveLength(1);
		const buttonProps = buttonCaptured[0] as Record<string, unknown>;
		expect(buttonProps["aria-label"]).toBe("Add destination");
		expect(buttonProps.disabled).toBe(false);
		expect(buttonProps.children).toBe("Add destination");
		expect(queryByTestId("AddIcon")).not.toBeNull();
	});

	test("disabledがundefinedの場合", () => {
		render(
			<EditToolbar
				setRows={setRows}
				setRowModesModel={setRowModesModel}
				disabled={undefined}
			/>,
		);

		const button = getFromGlobalRegistry("Button", namespace);
		const buttonCaptured = button?.getCaptured() ?? [];
		expect(buttonCaptured).toHaveLength(1);
		const buttonProps = buttonCaptured[0] as Record<string, unknown>;
		expect(buttonProps.disabled).toBe(false);
	});

	test("disabledがtrueの場合", () => {
		render(
			<EditToolbar
				setRows={setRows}
				setRowModesModel={setRowModesModel}
				disabled={true}
			/>,
		);

		const button = getFromGlobalRegistry("Button", namespace);
		const buttonCaptured = button?.getCaptured() ?? [];
		expect(buttonCaptured).toHaveLength(1);
		const buttonProps = buttonCaptured[0] as Record<string, unknown>;
		expect(buttonProps.disabled).toBe(true);
	});

	test("Add destinationボタンをクリックした場合", () => {
		render(
			<EditToolbar
				setRows={props.setRows}
				setRowModesModel={props.setRowModesModel}
			/>,
		);

		// Add destinationボタンをクリック
		const button = getFromGlobalRegistry("Button", namespace);
		const buttonCaptured = button?.getCaptured() ?? [];
		expect(buttonCaptured).toHaveLength(1);
		const buttonProps = buttonCaptured[0] as Record<string, unknown>;
		expect(buttonProps["aria-label"]).toBe("Add destination");

		// onClickを呼び出す
		const onClick = buttonProps.onClick as () => void;
		expect(onClick).toBeDefined();
		onClick();

		const newRows: GridRowsProp = [
			{
				id: "1",
				name: "test1",
				ipAddr: "192,168,0,1",
				dir: "/tmp1",
				isNew: false,
			},
			{
				id: mockRandomID,
				name: "",
				ipAddr: "",
				dir: "",
				isNew: true,
			},
		];

		const newModel: GridRowModesModel = {
			"1": { mode: "edit", fieldToFocus: "name" },
			[mockRandomID]: { mode: "edit", fieldToFocus: "name" },
		};

		// setRowsと setRowModesModel が呼ばれ、各配列の末尾に新規行と新規モデルが追加される
		const rowsUpdater = (setRows as Mock).mock.calls[0][0];
		expect(rowsUpdater(oldRows)).toEqual(newRows);
		const modelUpdater = (setRowModesModel as Mock).mock.calls[0][0];
		expect(modelUpdater(oldModel)).toEqual(newModel);
	});
});
