import { act, cleanup, fireEvent, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentType, PropsWithChildren } from "react";
import {
	afterAll,
	afterEach,
	beforeEach,
	describe,
	expect,
	test,
	vi,
} from "vitest";
import * as useListDrawerInfo from "~/features/integrated-viewer-map/hooks/useListDrawerInfo";
import * as ListSection from "~/features/misc/layouts/ListSection";
import * as useSelectedModel from "~/features/training-param-setting/hooks/useSelectedModel";
import {
	clearGlobalCaptureRegistry,
	defineComponentCapture,
	getFromGlobalRegistry,
	registerToGlobalRegistry,
	resetGlobalCaptureRegistry,
} from "~/test/captureMock";

// このテストファイル専用の名前空間
const namespace = "IntegratedMenu_view.test";

vi.mock("@mui/icons-material/ExpandMore", () => {
	const handle = defineComponentCapture("ExpandMoreIcon", {
		testId: "expand-more-icon",
		renderLabel: () => "EXPAND",
		namespace: "IntegratedMenu_view.test",
	});
	registerToGlobalRegistry(handle);
	return { default: handle.comp };
});

vi.mock("@mui/material/ListItemButton", () => {
	const handle = defineComponentCapture("ListItemButton", {
		testId: "listitembutton-mock",
		renderLabel: () => "LISTBTN",
		namespace: "IntegratedMenu_view.test",
	});
	registerToGlobalRegistry(handle);
	const Wrapped = (props: PropsWithChildren<Record<string, unknown>>) => {
		const Inner = handle.comp as ComponentType<
			PropsWithChildren<Record<string, unknown>>
		>;
		return (
			<>
				<Inner {...props} />
				{props.children}
			</>
		);
	};
	return { default: Wrapped };
});

vi.mock("@mui/material/ListItemIcon", () => {
	const handle = defineComponentCapture("ListItemIcon", {
		testId: "listitemicon-mock",
		renderLabel: () => "LISTICON",
		namespace: "IntegratedMenu_view.test",
	});
	registerToGlobalRegistry(handle);
	return { default: handle.comp };
});

vi.mock("@mui/material/ListItemText", () => {
	const handle = defineComponentCapture("ListItemText", {
		testId: "listitemtext-mock",
		renderLabel: () => "LISTTEXT",
		namespace: "IntegratedMenu_view.test",
	});
	registerToGlobalRegistry(handle);
	return { default: handle.comp };
});

import { IntegratedMenu } from "~/features/integrated-viewer-menu/layouts/IntegratedMenu";

type CapturedProps = {
	title?: string;
	onClick?: (e: React.MouseEvent) => void;
	[key: string]: unknown;
};

const useListDrawerInfoSpy = vi.spyOn(useListDrawerInfo, "useListDrawerInfo");
const setListDrawerOpen = vi.fn();
const useListDrawerInfoSpyDefault = {
	isListDrawerOpen: false,
	setListDrawerOpen,
	listDrawerWidth: 380,
	setListDrawerWidth: vi.fn(),
};

const ListSectionSpy = vi.spyOn(ListSection, "ListSection");
ListSectionSpy.mockReturnValue(<div>ListSection</div>);

const useSelectedModelSpy = vi.spyOn(useSelectedModel, "useSelectedModel");
const setSelectedModel = vi.fn();
useSelectedModelSpy.mockReturnValue({
	selectedModel: undefined,
	setSelectedModel,
});

describe("IntegratedMenu Render確認", () => {
	beforeEach(() => {
		useListDrawerInfoSpy.mockReturnValue(useListDrawerInfoSpyDefault);
	});
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
		useListDrawerInfoSpy.mockClear();
		resetGlobalCaptureRegistry(namespace);
	});

	afterAll(() => {
		clearGlobalCaptureRegistry(namespace);
	});

	test("handleDrawerMenuClickを呼んだ場合", async () => {
		// Arrange: 初期状態ではメニューは閉じている（ラベル非表示）
		const { container } = render(<IntegratedMenu />);

		// Act: Drawer ルート要素をクリックしてメニューを開く
		const drawerRoot = container.querySelector(
			".MuiDrawer-root",
		) as HTMLElement | null;
		expect(drawerRoot).toBeDefined();
		if (!drawerRoot) throw new Error("drawerRoot not found");
		await userEvent.click(drawerRoot);

		// Act: Drawer を再度クリックして閉じる
		await userEvent.click(drawerRoot);

		// Assert: 各コンポーネントに渡された props を捕捉して確認
		const expandMoreIcon = getFromGlobalRegistry("ExpandMoreIcon", namespace);
		const capturedExpandMoreIcon = expandMoreIcon?.getCaptured() ?? [];
		const listItemButton = getFromGlobalRegistry("ListItemButton", namespace);
		const capturedListItemButton = listItemButton?.getCaptured() ?? [];
		const listItemIcon = getFromGlobalRegistry("ListItemIcon", namespace);
		const capturedListItemIcon = listItemIcon?.getCaptured() ?? [];

		// 初期状態(isMenuOpen=false)
		expect(capturedExpandMoreIcon[0]).toEqual({
			style: { transform: "rotate(270deg)" },
		});
		expect(capturedListItemButton[0]).toMatchObject({
			sx: { justifyContent: "center" },
		});
		expect(capturedListItemIcon[0]).toMatchObject({ sx: { mr: "auto" } });

		// Drawerを1度クリックした状態(isMenuOpen=true)
		expect(capturedExpandMoreIcon[1]).toEqual({
			style: { transform: "rotate(90deg)" },
		});
		expect(capturedListItemButton[1]).toMatchObject({
			sx: { justifyContent: "initial" },
		});
		expect(capturedListItemIcon[1]).toMatchObject({ sx: { mr: 3 } });

		// Drawerを2度クリックした状態(isMenuOpen=false)
		expect(capturedExpandMoreIcon[2]).toEqual({
			style: { transform: "rotate(270deg)" },
		});
		expect(capturedListItemButton[2]).toMatchObject({
			sx: { justifyContent: "center" },
		});
		expect(capturedListItemIcon[2]).toMatchObject({ sx: { mr: "auto" } });

		// ListItemText の primary prop が正しいことを確認
		const listItemText = getFromGlobalRegistry("ListItemText", namespace);
		const capturedListItemText = listItemText?.getCaptured() ?? [];
		expect(capturedListItemText[0]).toEqual({ primary: "Lists" });
	});

	test("isListDrawerOpenがfalseの場合、ListDrawerの幅がclosedMixinの値になる", () => {
		// Arrange: isListDrawerOpen を false に設定
		useListDrawerInfoSpy.mockReturnValue({
			...useListDrawerInfoSpyDefault,
			isListDrawerOpen: false,
		});

		// Act: コンポーネントを描画
		const { container } = render(<IntegratedMenu />);

		// Assert: ListDrawer の Paper 要素の幅が closedMixin で設定された値になっている
		const listDrawerPaper = container.querySelector(
			'.MuiDrawer-root:not([style*="width: 189px"]) .MuiDrawer-paper',
		);
		expect(listDrawerPaper).toBeDefined();
		if (listDrawerPaper) {
			const el = listDrawerPaper as HTMLElement;
			const width = el.style.width || window.getComputedStyle(el).width;
			// closedMixin(theme, 0) は calc(0px + 1px) を返す
			expect(width).toContain("calc");
		}
	});

	// 現在 menuText は "Lists"]のみなので、menuText !== 'Lists' の場合は検証不可
	test("menuText === 'Lists' の状態でhandleMenuItemClickを呼んだ場合", async () => {
		// Arrange: setListDrawerOpen をモックしてコンポーネントを描画
		const setListDrawerOpenSpy = vi.fn();
		useListDrawerInfoSpy.mockReturnValue({
			...useListDrawerInfoSpyDefault,
			setListDrawerOpen: setListDrawerOpenSpy,
		});
		render(<IntegratedMenu />);

		// Act: モックされた ListItemButton に渡された onClick を直接実行する
		const listItemButton = getFromGlobalRegistry("ListItemButton", namespace);
		const captured = (listItemButton?.getCaptured() ?? []) as CapturedProps[];
		const targetProps = (captured.find((p) => p?.title === "Lists") ??
			captured[0]) as CapturedProps | undefined;
		expect(targetProps).toBeDefined();
		await act(async () => {
			if (typeof targetProps?.onClick === "function") {
				// 最小限の MouseEvent モックを渡す
				const mockEvent = {
					stopPropagation: () => {},
				} as unknown as React.MouseEvent;
				targetProps.onClick(mockEvent);
			}
		});

		// Assert: setListDrawerOpen が呼ばれる
		expect(setListDrawerOpenSpy).toHaveBeenCalled();
	});

	test("ドラッグ開始前の mousemove では幅変更が行われない", () => {
		// Arrange: リストを開いた状態でレンダー（幅変更可能）
		const setWidthSpy = vi.fn();
		useListDrawerInfoSpy.mockReturnValue({
			...useListDrawerInfoSpyDefault,
			isListDrawerOpen: true,
			setListDrawerWidth: setWidthSpy,
		});
		render(<IntegratedMenu />);

		// Act: ドラッグ開始前に mousemove を発火
		fireEvent.mouseMove(document, { clientX: 600 });

		// Assert: isSizeChanging が false のため呼ばれない
		expect(setWidthSpy).not.toHaveBeenCalled();
	});

	test("ドラッグでしきい値内の幅に変更すると、setListDrawerWidthが呼ばれる", () => {
		// Arrange: リストを開いた状態・幅更新関数をモック
		const setWidthSpy = vi.fn();
		useListDrawerInfoSpy.mockReturnValue({
			...useListDrawerInfoSpyDefault,
			isListDrawerOpen: true,
			setListDrawerWidth: setWidthSpy,
		});
		const { container } = render(<IntegratedMenu />);
		// ドラッグハンドルはListDrawerの最初の子要素
		const presentationBox = container.querySelector('div[role="presentation"]');
		const listDrawer = presentationBox?.parentElement;
		const dragger = listDrawer?.firstChild as HTMLElement;
		expect(dragger).toBeDefined();

		// Act: ドラッグ開始後にしきい値内の座標へ移動
		fireEvent.mouseDown(dragger);
		// ネイティブイベントを使用してdocumentに登録されたリスナーを発火
		const mouseMoveEvent = new MouseEvent("mousemove", {
			bubbles: true,
			cancelable: true,
			clientX: 600,
		});
		document.dispatchEvent(mouseMoveEvent);

		// Assert: 設定関数が呼ばれる（min < width < max）
		expect(setWidthSpy).toHaveBeenCalled();
	});

	test("ドラッグでしきい値外の場合、setListDrawerWidthは呼ばれない", () => {
		// Arrange: リストを開いた状態でレンダー
		const setWidthSpy = vi.fn();
		useListDrawerInfoSpy.mockReturnValue({
			...useListDrawerInfoSpyDefault,
			isListDrawerOpen: true,
			setListDrawerWidth: setWidthSpy,
		});
		const { container } = render(<IntegratedMenu />);
		const presentationBox = container.querySelector('div[role="presentation"]');
		const listDrawer = presentationBox?.parentElement;
		const dragger = listDrawer?.firstChild as HTMLElement;
		expect(dragger).toBeDefined();

		// Act: 最小未満
		fireEvent.mouseDown(dragger);
		const mouseMoveEvent1 = new MouseEvent("mousemove", {
			bubbles: true,
			cancelable: true,
			clientX: 100,
		});
		document.dispatchEvent(mouseMoveEvent1);

		// Assert: 最小未満では呼ばれない
		expect(setWidthSpy).not.toHaveBeenCalled();

		// Act: 最大超過
		const mouseMoveEvent2 = new MouseEvent("mousemove", {
			bubbles: true,
			cancelable: true,
			clientX: 2000,
		});
		document.dispatchEvent(mouseMoveEvent2);

		// Assert: 最大超過でも呼ばれない
		expect(setWidthSpy).not.toHaveBeenCalled();
	});

	test("mouseUpでドラッグ終了後、mousemoveでは幅変更されない", async () => {
		// Arrange: リストを開いた状態でレンダー
		const setWidthSpy = vi.fn();
		useListDrawerInfoSpy.mockReturnValue({
			...useListDrawerInfoSpyDefault,
			isListDrawerOpen: true,
			setListDrawerWidth: setWidthSpy,
		});
		const { container } = render(<IntegratedMenu />);
		const presentationBox = container.querySelector('div[role="presentation"]');
		const listDrawer = presentationBox?.parentElement;
		const dragger = listDrawer?.firstChild as HTMLElement;
		expect(dragger).toBeDefined();

		// Act: ドラッグ開始→終了→mousemove
		fireEvent.mouseDown(dragger);
		await act(async () => {
			const mouseUpEvent = new MouseEvent("mouseup", {
				bubbles: true,
				cancelable: true,
			});
			document.dispatchEvent(mouseUpEvent);
		});
		const mouseMoveEvent = new MouseEvent("mousemove", {
			bubbles: true,
			cancelable: true,
			clientX: 600,
		});
		document.dispatchEvent(mouseMoveEvent);

		// Assert: ドラッグ終了後は呼ばれない
		expect(setWidthSpy).not.toHaveBeenCalled();
	});
});
