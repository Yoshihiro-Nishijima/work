import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

vi.mock("@mui/icons-material/Help", () => ({
	default: () =>
		require("react").createElement("span", {
			"data-testid": "HelpIcon",
		}),
}));

// MUIのIconButtonとTypographyとListItemをモック
const namespace = "ADCHelpButton_view.test";
vi.mock("@mui/material/IconButton", () => {
	const iconButtonHandle = defineComponentCapture("IconButton", {
		testId: "icon-button-mock",
		renderLabel: (props) => {
			const p = props as { children?: React.ReactNode };
			return p.children ?? "ICON_BUTTON";
		},
		namespace: "ADCHelpButton_view.test",
	});
	const IconButton = React.forwardRef<HTMLDivElement, Record<string, unknown>>(
		(props, ref) => {
			const element = iconButtonHandle.comp(
				props as Record<string, unknown>,
			) as React.ReactElement;
			return React.cloneElement(element, { ...props, ref });
		},
	);
	registerToGlobalRegistry(iconButtonHandle);
	return { default: IconButton };
});
vi.mock("@mui/material/Typography", () => {
	const typographyHandle = defineComponentCapture("Typography", {
		testId: "typography-mock",
		renderLabel: (props) => {
			const p = props as { children?: React.ReactNode };
			return p.children ?? "TYPOGRAPHY";
		},
		namespace: "ADCHelpButton_view.test",
	});
	registerToGlobalRegistry(typographyHandle);
	return { default: typographyHandle.comp };
});
vi.mock("@mui/material", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@mui/material")>();
    const listitemHandle = defineComponentCapture("ListItem", {
        testId: "listitem-mock",
        renderLabel: (props) => {
            const p = props as { children?: React.ReactNode };
            return p.children ?? "LISTITEM";
        },
        namespace: "ADCHelpButton_view.test",
    });
    registerToGlobalRegistry(listitemHandle);
    return {
        ...actual,
        ListItem: listitemHandle.comp,
    };
});

import { createTheme } from "@mui/material/styles";
import { ADCHelpButton } from "~/features/adc-annotation/components/ADCHelpButton";

const defaultTheme = createTheme();

const TOP = 8;
const RIGHT = 100;

// Tooltip で表示される内容を検証するための関数
// 一部文字列はListItemTextのprimaryのフラグメントにある文字列の一部としてレンダリングされるため、正規表現での検証とする
const assertTooltipMessage = () => {
	const typography = getFromGlobalRegistry("Typography", namespace);
	const typographyCaptured =
		(typography?.getCaptured() as Record<string, unknown>[]) ?? [];
	expect(typographyCaptured.length).toBe(5);
	const listItem = getFromGlobalRegistry("ListItem", namespace);
	const listItemCaptured = listItem?.getCaptured() ?? [];
	expect(listItemCaptured).toHaveLength(3);

	// サブタイトルブロック
	expect(typographyCaptured[0]).toMatchObject({
		variant: "subtitle2",
		children: "Guide",
	});

	// NumKey(1~9/0) 説明ブロック
	expect(listItemCaptured[0]).toMatchObject({
		disableGutters: true,
	});
	const listItems = screen.getAllByTestId("listitem-mock");
	const numKeyBlock = within(listItems[0]);
	expect(numKeyBlock.queryByText(/NumKey/)).not.toBeNull();
	expect(typographyCaptured[1]).toMatchObject({
		component: "span",
		children: "1–9",
	});
	expect(numKeyBlock.queryByText(/ \/ /)).not.toBeNull();
	expect(typographyCaptured[2]).toMatchObject({
		component: "span",
		children: "0",
	});
	expect(
		numKeyBlock.queryByText(/=10 : Set a value 1-10 to the selected item./),
	).not.toBeNull();

	// Delete/Backspace 説明ブロック
	expect(listItemCaptured[1]).toMatchObject({
		disableGutters: true,
	});
	expect(typographyCaptured[3]).toMatchObject({
		component: "span",
		children: "Delete / Backspace",
	});
	const deleteBlock = within(listItems[1]);
	expect(
		deleteBlock.queryByText(
			/: Delete the value from the selected item and set 0/,
		),
	).not.toBeNull();
	expect(deleteBlock.queryByText(/\(=undefined\)\./)).not.toBeNull();

	// Esc 説明ブロック
	expect(listItemCaptured[2]).toMatchObject({
		disableGutters: true,
	});
	expect(typographyCaptured[4]).toMatchObject({
		component: "span",
		children: "Esc",
	});
	const escBlock = within(listItems[2]);
	expect(
		escBlock.queryByText(/: Discard the change of the selected item\./),
	).not.toBeNull();
};

describe("ADCHelpButton Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		vi.useRealTimers();
		resetGlobalCaptureRegistry(namespace);
	});
	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	test("プロパティ指定なしの場合", async () => {
        const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		vi.useFakeTimers();
		render(<ADCHelpButton />);

		const iconButton = getFromGlobalRegistry("IconButton", namespace);
		expect(iconButton?.getLast()).toMatchObject({
			sx: {
				textTransform: "none",
				position: "absolute",
				top: 4,
				right: 130,
				color: defaultTheme.palette.primary.contrastText,
			},
		});
		expect(screen.getByTestId("HelpIcon")).not.toBeNull();

		// Act: Tooltip の表示をトリガーするためにホバーイベントを発火
		await user.hover(screen.getByTestId("icon-button-mock"));
		await vi.advanceTimersByTimeAsync(200);

        // Assert: helpMessage 検証
		assertTooltipMessage();
	});

	test("プロパティ指定ありの場合", async () => {
        const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
		vi.useFakeTimers();
		render(<ADCHelpButton top={TOP} right={RIGHT} />);

		const iconButton = getFromGlobalRegistry("IconButton", namespace);
		expect(iconButton?.getLast()).toMatchObject({
			sx: {
				textTransform: "none",
				position: "absolute",
				top: TOP,
				right: RIGHT,
				color: defaultTheme.palette.primary.contrastText,
			},
		});

		expect(screen.getByTestId("HelpIcon")).not.toBeNull();

        // Act: Tooltip の表示をトリガーするためにホバーイベントを発火
		await user.hover(screen.getByTestId("icon-button-mock"));
		await vi.advanceTimersByTimeAsync(200);

        // Assert: helpMessage 検証
		assertTooltipMessage();
	});
});
