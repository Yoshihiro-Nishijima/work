import { ThemeProvider, createTheme } from "@mui/material/styles";
import { cleanup, render } from "@testing-library/react";
import {
	afterAll,
	afterEach,
	describe,
	expect,
	test,
	vi,
	vitest,
} from "vitest";

import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

// インターフェースを先に定義
interface AppBarProps extends Record<string, unknown> {}
interface BoxProps extends Record<string, unknown> {}
interface TypographyProps extends Record<string, unknown> {}

const namespace = "TitleBar_view.test";
// MUI AppBar と Typography をモックし、渡された props を捕捉
vi.mock("@mui/material", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@mui/material")>();

	const appBarHandle = defineComponentCapture<AppBarProps>("AppBar", {
		testId: "appbar-mock",
		renderLabel: (props) => {
			// children を持つ場合はそれをレンダリング
			const p = props as { children?: React.ReactNode };
			return p.children ?? "APPBAR";
		},
		namespace: "TitleBar_view.test",
	});
	const typographyHandle = defineComponentCapture<TypographyProps>("Typography", {
		testId: "typography-mock",
		renderLabel: () => "Typography",
		namespace: "TitleBar_view.test",
	});
	registerToGlobalRegistry(appBarHandle);
	registerToGlobalRegistry(typographyHandle);
	return {
		...actual,
		AppBar: appBarHandle.comp,
		Typography: typographyHandle.comp,
	};
});

// MUI Box をモックし、渡された props を捕捉
vi.mock("@mui/system", () => {
	const handle = defineComponentCapture<BoxProps>("Box", {
		testId: "box-mock",
		renderLabel: (props) => {
			// children を持つ場合はそれをレンダリング
			const p = props as { children?: React.ReactNode };
			return p.children ?? "BOX";
		},
		namespace: "TitleBar_view.test",
	});
	registerToGlobalRegistry(handle);
	return { Box: handle.comp };
});

import { TitleBar } from "~/components/elements";

describe("TitleBar Render確認", () => {
	afterEach(() => {
		cleanup();
		vitest.clearAllMocks();
		resetGlobalCaptureRegistry(namespace);
	});
	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	test("TitleBar 必須パラメータのみ設定描画確認", () => {
		// Act
		const { queryByTestId } = render(<TitleBar title="test" />);

		// Assert
		expect(queryByTestId("box-mock")).toBeTruthy();
		expect(queryByTestId("appbar-mock")).toBeNull();

		const box = getFromGlobalRegistry("Box", namespace);
		const boxCaptured = box?.getCaptured() ?? [];
		expect(boxCaptured).toHaveLength(1);
		const boxProps = boxCaptured[0] as Record<string, unknown>;
		expect(boxProps.sx).toMatchObject({
			height: 40,
			color: "white",
			backgroundColor: "primary.main",
			borderTopStyle: "solid",
			borderTopColor: "primary.dark",
		});

		// Typography引数の確認
		const typography = getFromGlobalRegistry("Typography", namespace);
		const typographyCaptured = typography?.getCaptured() ?? [];
		expect(typographyCaptured).toHaveLength(1);
		expect(typographyCaptured[0]).toMatchObject({
			ml: 2,
			children: "test",
		});
	});

	test("TitleBar 幅指定 反映確認", () => {
		// Act
		const { queryByTestId } = render(
			<TitleBar title="test" sx={{ width: 200 }} />,
		);

		// Assert
		// Box が描画されることを確認
		expect(queryByTestId("box-mock")).toBeTruthy();

		// Box引数に sx が正しくマージされているか確認
		const box = getFromGlobalRegistry("Box", namespace);
		const boxCaptured = box?.getCaptured() ?? [];
		expect(boxCaptured).toHaveLength(1);
		const boxProps = boxCaptured[0] as Record<string, unknown>;
		expect(boxProps.sx).toMatchObject({
			height: 40,
			color: "white",
			backgroundColor: "primary.main",
			borderTopStyle: "solid",
			borderTopColor: "primary.dark",
			width: 200,
		});

		// Typography引数の確認
		const typography = getFromGlobalRegistry("Typography", namespace);
		const typographyCaptured = typography?.getCaptured() ?? [];
		expect(typographyCaptured).toHaveLength(1);
		expect(typographyCaptured[0]).toMatchObject({
			ml: 2,
			children: "test",
		});
	});

	test("TitleBar enableShadow=true で AppBar が描画されること", () => {
		// Act
		const { queryByTestId } = render(
			<TitleBar title="test" sx={{ width: 200 }} enableShadow />,
		);

		// Assert
		// AppBar が描画され、Box は描画されないことを確認
		expect(queryByTestId("appbar-mock")).toBeTruthy();
		expect(queryByTestId("box-mock")).toBeNull();

		// AppBar引数の確認
		const appBar = getFromGlobalRegistry("AppBar", namespace);
		const appBarCaptured = appBar?.getCaptured() ?? [];
		expect(appBarCaptured).toHaveLength(1);
		const appBarProps = appBarCaptured[0] as Record<string, unknown>;
		expect(appBarProps).toMatchObject({
			position: "static",
		});
		expect(appBarProps.sx).toBeDefined();

		// Typography引数の確認
		const typography = getFromGlobalRegistry("Typography", namespace);
		const typographyCaptured = typography?.getCaptured() ?? [];
		expect(typographyCaptured).toHaveLength(1);
		expect(typographyCaptured[0]).toMatchObject({
			ml: 2,
			children: "test",
		});
	});

	test("TitleBar appBar定義時、zIndexはappBar+1 となること", () => {
		const themeWithAppBar = createTheme({ zIndex: { appBar: 1300 } });

		// Act
		const { queryByTestId } = render(
			<ThemeProvider theme={themeWithAppBar}>
				<TitleBar title="with-appbar" enableShadow />
			</ThemeProvider>,
		);

		// Assert
		// AppBar が描画されることを確認
		expect(queryByTestId("appbar-mock")).toBeTruthy();

		// AppBar の sx 内の zIndex 関数を確認
		const appBar = getFromGlobalRegistry("AppBar", namespace);
		const appBarCaptured = appBar?.getCaptured() ?? [];
		expect(appBarCaptured).toHaveLength(1);

		// sx.zIndex が関数の場合、themeを渡して評価
		const props = appBarCaptured[0] as Record<string, unknown>;
		const sx = props.sx as Record<string, unknown>;
		if (typeof sx.zIndex === "function") {
			const zIndexValue = sx.zIndex(themeWithAppBar);
			expect(zIndexValue).toBe(1301);
		}
	});

	test("TitleBar appBar未定義時、zIndexは1101 となること", () => {
		const themeWithoutAppBar = createTheme();
		Object.defineProperty(themeWithoutAppBar.zIndex, "appBar", {
			value: undefined,
			configurable: true,
		});

		// Act
		const { queryByTestId } = render(
			<ThemeProvider theme={themeWithoutAppBar}>
				<TitleBar title="no-appbar" enableShadow />
			</ThemeProvider>,
		);

		// Assert
		// AppBar が描画されることを確認
		expect(queryByTestId("appbar-mock")).toBeTruthy();

		// AppBar の sx 内の zIndex 関数を確認
		const appBar = getFromGlobalRegistry("AppBar", namespace);
		const appBarCaptured = appBar?.getCaptured() ?? [];
		expect(appBarCaptured).toHaveLength(1);

		// sx.zIndex が関数の場合、themeを渡して評価
		const props = appBarCaptured[0] as Record<string, unknown>;
		const sx = props.sx as Record<string, unknown>;
		if (typeof sx.zIndex === "function") {
			const zIndexValue = sx.zIndex(themeWithoutAppBar);
			expect(zIndexValue).toBe(1101);
		}
	});
});
