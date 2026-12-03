import { cleanup, render } from "@testing-library/react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";

import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

const namespace = "WithSortableHeaderTooltip_view.test";

interface BoxProps extends Record<string, unknown> {}
// MUI Box をモックし、渡された props を捕捉
vi.mock("@mui/material", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@mui/material")>();

	const boxHandle = defineComponentCapture<BoxProps>("Box", {
		renderLabel: (props) => {
			// children を持つ場合はそれをレンダリング
			const p = props as { children?: React.ReactNode };
			return p.children ?? "BOX";
		},
		namespace: "WithSortableHeaderTooltip_view.test",
	});
	registerToGlobalRegistry(boxHandle);
	return {
		...actual,
		Box: boxHandle.comp,
	};
});

import {
	TOOLTIP_TEXT,
	WithSortableHeaderTooltip,
} from "~/components/elements/DataGrid/WithSortableHeaderTooltip";

const sortableCols = [
	{
		field: "name",
		headerName: "Name",
		type: "string",
		sortable: true,
	},
];
const actionsCols = [
	{
		field: "actions",
		headerName: "Actions",
		type: "actions",
		sortable: true,
	},
];

describe("WithSortableHeaderTooltip", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		resetGlobalCaptureRegistry(namespace);
	});
	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	test("sortableがtrueかつtypeがactionsでない列の場合", () => {
		const result = WithSortableHeaderTooltip(sortableCols);
		const element = result[0]?.renderHeader?.({
			colDef: { headerName: "Name" },
		} as unknown as import("@mui/x-data-grid-pro").GridColumnHeaderParams);

		if (element) {
			render(element);
		}

		expect(result[0]).toMatchObject({
			...sortableCols[0],
		});

		const box = getFromGlobalRegistry("Box", namespace);
		const captured = box?.getCaptured() ?? [];
		expect(captured.length).toBe(2);

		const headerProps = captured[0] as Record<string, unknown>;
		expect(headerProps.children).toContain("Name");

		const TooltipProps = captured[1] as Record<string, unknown>;
		expect(TooltipProps).toMatchObject({
			title: `Name\n${TOOLTIP_TEXT}`,
			sx: { position: "absolute", inset: 0 },
		});
	});

	test("sortableがfalseかつtypeがactionsでない列の場合", () => {
		const result = WithSortableHeaderTooltip([
			{ ...sortableCols[0], sortable: false },
		]);
		const element = result[0]?.renderHeader?.({
			colDef: { headerName: "Name" },
		} as unknown as import("@mui/x-data-grid-pro").GridColumnHeaderParams);

		if (element) {
			render(element);
		}

		expect(result[0]).toMatchObject({
			...sortableCols[0],
			sortable: false,
		});

		const box = getFromGlobalRegistry("Box", namespace);
		const captured = box?.getCaptured() ?? [];
		expect(captured.length).toBe(0);
	});

	test("sortableがtrueかつtypeがactionsの列の場合", () => {
		const result = WithSortableHeaderTooltip(actionsCols);
		const element = result[0]?.renderHeader?.({
			colDef: { headerName: "Actions" },
		} as unknown as import("@mui/x-data-grid-pro").GridColumnHeaderParams);

		if (element) {
			render(element);
		}

		expect(result[0]).toMatchObject(actionsCols[0]);

		const box = getFromGlobalRegistry("Box", namespace);
		const captured = box?.getCaptured() ?? [];
		expect(captured.length).toBe(0);
	});

	test("sortableがfalseかつtypeがactionsの列の場合", () => {
		const result = WithSortableHeaderTooltip([
			{ ...actionsCols[0], sortable: false },
		]);
		const element = result[0]?.renderHeader?.({
			colDef: { headerName: "Actions" },
		} as unknown as import("@mui/x-data-grid-pro").GridColumnHeaderParams);

		if (element) {
			render(element);
		}

		expect(result[0]).toMatchObject({
			...actionsCols[0],
			sortable: false,
		});

		const box = getFromGlobalRegistry("Box", namespace);
		const captured = box?.getCaptured() ?? [];
		expect(captured.length).toBe(0);
	});

	test("列にrenderHeaderが定義されている場合はその結果を使用する", () => {
		const customRenderHeader = vi.fn(() => "Custom Header");
		const result = WithSortableHeaderTooltip([
			{
				field: "custom",
				headerName: "Custom",
				sortable: true,
				renderHeader: customRenderHeader,
			},
		]);

		const params = {
			colDef: { headerName: "Custom" },
		} as unknown as import("@mui/x-data-grid-pro").GridColumnHeaderParams;
		const element = result[0]?.renderHeader?.(params);

		if (element) {
			render(element);
		}

		expect(customRenderHeader).toHaveBeenCalledWith(params);

		const box = getFromGlobalRegistry("Box", namespace);
		const captured = box?.getCaptured() ?? [];
		expect(captured.length).toBe(2);

		const headerProps = captured[0] as Record<string, unknown>;
		expect(headerProps.children).toMatchObject([
			expect.anything(),
			"Custom Header",
		]);

		const tooltipProps = captured[1] as Record<string, unknown>;
		expect(tooltipProps).toMatchObject({
			title: `Custom\n${TOOLTIP_TEXT}`,
		});
	});
});
