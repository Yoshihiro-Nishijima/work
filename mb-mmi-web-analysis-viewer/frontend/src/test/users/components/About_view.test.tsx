import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, describe, expect, test, vi } from "vitest";
import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

vi.mock("@mui/icons-material/InfoOutlined", () => ({
	default: () =>
		require("react").createElement("span", {
			"data-testid": "InfoOutlinedIcon",
		}),
}));

interface ListItemTextProps extends Record<string, unknown> {}

const namespace = "About_view.test";
vi.mock("@mui/material", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@mui/material")>();
	const listItemTextHandle = defineComponentCapture<ListItemTextProps>(
		"ListItemText",
		{
			testId: "listitemtext-mock",
			renderLabel: (props) => {
				const p = props as { children?: React.ReactNode };
				return p.children ?? "LIST_ITEM_TEXT";
			},
			namespace: "About_view.test",
		},
	);
	registerToGlobalRegistry(listItemTextHandle);
	return {
		...actual,
		ListItemText: listItemTextHandle.comp,
	};
});

import { About } from "~/features/users/components/About";
import * as AboutDialog from "~/features/users/components/AboutDialog";

const setIsMenuOpen = vi.fn();

const aboutDialogSpy = vi.spyOn(AboutDialog, "AboutDialog");
aboutDialogSpy.mockReturnValue(<div>AboutDialogMock</div>);

describe("About", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		resetGlobalCaptureRegistry(namespace);
	});
	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	test("isAboutDialogOpenがfalseの場合", () => {
		const { queryByTestId } = render(<About setIsMenuOpen={setIsMenuOpen} />);

		expect(queryByTestId("InfoOutlinedIcon")).not.toBeNull();

		const listItemText = getFromGlobalRegistry("ListItemText", namespace);
		const listItemTextCaptured = listItemText?.getCaptured() ?? [];
		expect(listItemTextCaptured).toHaveLength(1);
		expect(listItemTextCaptured[0]).toMatchObject({
			children: "About",
		});

		expect(aboutDialogSpy).not.toBeCalled();
	});

	test("handleClickAboutを動作させ、isAboutDialogOpenをtrueにした場合", async () => {
		render(<About setIsMenuOpen={setIsMenuOpen} />);

		// MenuItemをクリックしてダイアログを表示
		const user = userEvent.setup();
		await user.click(screen.getByText("About"));

		await waitFor(() => {
			expect(aboutDialogSpy).toHaveBeenCalledWith(
				expect.objectContaining({
					isAboutDialogOpen: true,
				}),
				{},
			);
		});
	});

	test("setIsAboutOpenを動作させた場合", async () => {
		render(<About setIsMenuOpen={setIsMenuOpen} />);

		// Act: MenuItemをクリックしてダイアログを表示
		const user = userEvent.setup();
		await user.click(screen.getByText("About"));

		// Assert: AboutDialogに渡された引数を検証
		expect(aboutDialogSpy).toBeCalledWith(
			expect.objectContaining({
				isAboutDialogOpen: true,
			}),
			{},
		);

		// Assert: AboutDialogが表示されていることを確認
		expect(screen.queryByText("AboutDialogMock")).not.toBeNull();

		// Act: setIsAboutDialogOpenを呼び出す
		const setIsAboutDialogOpenProp =
			aboutDialogSpy.mock.calls[0][0].setIsAboutDialogOpen;
		setIsAboutDialogOpenProp(false);

		// Assert
		expect(setIsMenuOpen).toBeCalledWith(false);

		// setIsAboutDialogOpenがfalseで呼ばれてisAboutDialogOpenがfalseになり、
		// AboutDialogが表示されなくなる
		await waitFor(() => {
			expect(screen.queryByText("AboutDialogMock")).toBeNull();
		});
	});
});
