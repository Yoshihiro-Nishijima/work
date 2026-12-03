import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as ToastModule from "~/components/elements/Toast";
import * as ChipXYSetting from "~/features/integrated-viewer-map/components/ChipXYSetting";
import { SFovViewOpenModal } from "~/features/integrated-viewer-map/components/SFovViewOpenModal";
import * as SFovXYSetting from "~/features/integrated-viewer-map/components/SFovXYSetting";
import * as useListDrawerInfo from "~/features/integrated-viewer-map/hooks/useListDrawerInfo";
import * as useSFov from "~/features/integrated-viewer-map/hooks/useSFov";
import * as TitleBarWithCloseButton from "~/features/integrated-viewer-sfov-view/components/TitleBarWithCloseButton";
import * as useSFovViewModal from "~/features/integrated-viewer-sfov-view/hooks/useSFovViewModal";

// SFovViewOpenModal.tsxのPrivate定数
const TOAST_TOP_MARGIN = 20;
const BUTTON_LEFT_MARGIN = 5;
const SFOV_NOT_FOUND_MESSAGE =
	"Not Found at the specified coordinates. Please check the values and try again.";

const chipXYSettingSpy = vi.spyOn(ChipXYSetting, "ChipXYSetting");
chipXYSettingSpy.mockReturnValue(<div>ChipXYSetting</div>);

const sFovXYSettingSpy = vi.spyOn(SFovXYSetting, "SFovXYSetting");
sFovXYSettingSpy.mockReturnValue(<div>SFovXYSetting</div>);

const TitleBarWithCloseButtonSpy = vi.spyOn(
	TitleBarWithCloseButton,
	"TitleBarWithCloseButton",
);
TitleBarWithCloseButtonSpy.mockReturnValue(<div>TitleBarWithCloseButton</div>);

const useSFovViewModalSpy = vi.spyOn(useSFovViewModal, "useSFovViewModal");
const updateSFovViewModalOpen = vi.fn();
const useSFovViewModalSpyDefault = {
	isSFovViewModalOpen: false,
	updateSFovViewModalOpen,
};
useSFovViewModalSpy.mockReturnValue(useSFovViewModalSpyDefault);

const useSFovSpy = vi.spyOn(useSFov, "useSFov");
const setMfovnoAndSfovno = vi.fn();
setMfovnoAndSfovno.mockResolvedValue(true);
const useSFovSpyDefault = {
	chipX: 1,
	chipY: 2,
	sFovX: 1000,
	sFovY: 2000,
	coordX: 3140214,
	coordY: 7698036,
	setChipX: vi.fn(),
	setChipY: vi.fn(),
	setSFovX: vi.fn(),
	setSFovY: vi.fn(),
	setMfovnoAndSfovno,
	notFoundSFov: false,
	setIsSpecifiedCoordInSelectedSFov: vi.fn(),
	isSpecifiedCoordInSFov: false,
	getSpecifiedCoordForCanvas: vi.fn(),
};
useSFovSpy.mockReturnValue(useSFovSpyDefault);

const useListDrawerInfoSpy = vi.spyOn(useListDrawerInfo, "useListDrawerInfo");
const useListDrawerInfoSpyDefault = {
	isListDrawerOpen: false,
	setListDrawerOpen: vi.fn(),
	listDrawerWidth: 380,
	setListDrawerWidth: vi.fn(),
};

const rectSpy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect");

describe("SFovViewOpenModal Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		useSFovSpy.mockReset();
		useListDrawerInfoSpy.mockReset();
		rectSpy.mockRestore();
	});

	test("refBoundのbottomとleftが存在する場合、その値でトースト表示位置が計算される", async () => {
		// Arrange: getBoundingClientRect をモックして bottom=100, left=50 を返す
		const rectMock = {
			bottom: 100,
			left: 50,
			right: 150,
			top: 50,
			x: 50,
			y: 50,
			width: 100,
			height: 50,
			toJSON: () => ({}) as Record<string, unknown>,
		} as DOMRect;

		rectSpy.mockReturnValue(rectMock);

		setMfovnoAndSfovno.mockRejectedValue("getFov Fail.");
		useSFovSpy.mockReturnValue({
			...useSFovSpyDefault,
			setMfovnoAndSfovno,
		});
		useListDrawerInfoSpy.mockReturnValue(useListDrawerInfoSpyDefault);
		const toastSpy = vi.spyOn(ToastModule, "Toast");
		render(<SFovViewOpenModal />);

		// Act: ダイアログを開き、Goクリックでエラーを発生させる
		const user = userEvent.setup();
		const openBtn = screen.getByRole("button", { name: "Go To Position" });
		await user.click(openBtn);
		const goBtn = screen.getByRole("button", { name: "Go" });
		await user.click(goBtn);

		// Assert: Toastの表示位置(top/left)が計算通りであること
		await waitFor(() => {
			const toastProps = toastSpy.mock.calls.at(-1)?.[0];
			expect(toastProps?.displayPosition?.top).toBe(
				`${rectMock.bottom + TOAST_TOP_MARGIN}px`,
			);
			expect(toastProps?.displayPosition?.left).toBe(`${rectMock.left}px`);
		});
	});

	test("refBoundのbottomとleftがundefinedの場合、0としてトースト表示位置が計算される", async () => {
		// Arrange: getBoundingClientRectがundefined要素を返すようにモック
		const rectMockUndefined = {
			bottom: undefined,
			left: undefined,
			right: 0,
			top: 0,
			x: 0,
			y: 0,
			width: 0,
			height: 0,
			toJSON: () => ({}) as Record<string, unknown>,
		} as unknown as DOMRect;
		rectSpy.mockReturnValue(rectMockUndefined);

		setMfovnoAndSfovno.mockRejectedValue("getFov Fail.");
		useSFovSpy.mockReturnValue({
			...useSFovSpyDefault,
			setMfovnoAndSfovno,
		});
		useListDrawerInfoSpy.mockReturnValue(useListDrawerInfoSpyDefault);
		const toastSpy = vi.spyOn(ToastModule, "Toast");
		render(<SFovViewOpenModal />);

		// Act: ダイアログを開き、Goクリックでエラーを発生させる
		const user = userEvent.setup();
		const openBtn = screen.getByRole("button", { name: "Go To Position" });
		await user.click(openBtn);
		const goBtn = screen.getByRole("button", { name: "Go" });
		await user.click(goBtn);

		// Assert: bottom/leftがundefinedの場合、0にフォールバック
		await waitFor(() => {
			const toastProps = toastSpy.mock.calls.at(-1)?.[0];
			expect(toastProps?.displayPosition?.top).toBe(`${TOAST_TOP_MARGIN}px`);
			expect(toastProps?.displayPosition?.left).toBe("0px");
		});
	});

	test("errorMessageが存在する場合、Toastが表示される", async () => {
		// Arrange: setMfovnoAndSfovnoがエラーを投げる
		setMfovnoAndSfovno.mockRejectedValue("getFov Fail.");
		useSFovSpy.mockReturnValue({
			...useSFovSpyDefault,
			setMfovnoAndSfovno,
		});
		useListDrawerInfoSpy.mockReturnValue(useListDrawerInfoSpyDefault);
		const toastSpy = vi.spyOn(ToastModule, "Toast");
		render(<SFovViewOpenModal />);

		// Act: ダイアログを開き、Goをクリック
		const user = userEvent.setup();
		const openBtn = screen.getByRole("button", { name: "Go To Position" });
		await user.click(openBtn);
		const goBtn = screen.getByRole("button", { name: "Go" });
		await user.click(goBtn);

		// Assert: Toastがerrorで開いている
		await waitFor(() => {
			const toastProps = toastSpy.mock.calls.at(-1)?.[0];
			expect(toastProps?.message).toBe("getFov Fail.");
			expect(toastProps?.trigger.isOpen).toBe(true);
			expect(toastProps?.severity).toBe("error");
		});
	});

	test("errorMessageが存在しない場合、Toastは表示されない", async () => {
		// Arrange: setMfovnoAndSfovnoが成功する
		setMfovnoAndSfovno.mockResolvedValue(true);
		useSFovSpy.mockReturnValue({
			...useSFovSpyDefault,
			setMfovnoAndSfovno,
		});
		useListDrawerInfoSpy.mockReturnValue(useListDrawerInfoSpyDefault);
		const toastSpy = vi.spyOn(ToastModule, "Toast");
		render(<SFovViewOpenModal />);

		// Act: ダイアログを開き、Goをクリック
		const user = userEvent.setup();
		const openBtn = screen.getByRole("button", { name: "Go To Position" });
		await user.click(openBtn);
		const goBtn = screen.getByRole("button", { name: "Go" });
		await user.click(goBtn);

		// Assert: Toastはsuccessで閉じている(isOpen=false)
		await waitFor(() => {
			const toastProps = toastSpy.mock.calls.at(-1)?.[0];
			expect(toastProps?.trigger.isOpen).toBe(false);
		});
	});

	test("setMfovnoAndSfovnoがtrueを返す場合、updateSFovViewModalOpenが呼ばれる", async () => {
		// Arrange: setMfovnoAndSfovnoがtrueを返す
		setMfovnoAndSfovno.mockResolvedValue(true);
		useSFovSpy.mockReturnValue({
			...useSFovSpyDefault,
			setMfovnoAndSfovno,
		});
		useListDrawerInfoSpy.mockReturnValue(useListDrawerInfoSpyDefault);

		render(<SFovViewOpenModal />);

		// Act: ダイアログを開き、Goをクリック
		const user = userEvent.setup();
		const openBtn = screen.getByRole("button", { name: "Go To Position" });
		await user.click(openBtn);
		const goBtn = screen.getByRole("button", { name: "Go" });
		await user.click(goBtn);

		// Assert: setMfovnoAndSfovno と updateSFovViewModalOpen が呼ばれる
		await waitFor(() => {
			expect(setMfovnoAndSfovno).toBeCalled();
			expect(updateSFovViewModalOpen).toBeCalledWith(true);
		});
	});

	test("setMfovnoAndSfovnoがfalseを返す場合、updateSFovViewModalOpenは呼ばれない", async () => {
		// Arrange: setMfovnoAndSfovnoがfalseを返す
		setMfovnoAndSfovno.mockResolvedValue(false);
		useSFovSpy.mockReturnValue({
			...useSFovSpyDefault,
			setMfovnoAndSfovno,
			notFoundSFov: true,
		});
		useListDrawerInfoSpy.mockReturnValue(useListDrawerInfoSpyDefault);

		render(<SFovViewOpenModal />);

		// Act: ダイアログを開き、Goをクリック
		const user = userEvent.setup();
		const openBtn = screen.getByRole("button", { name: "Go To Position" });
		await user.click(openBtn);
		const goBtn = screen.getByRole("button", { name: "Go" });
		await user.click(goBtn);

		// Assert: setMfovnoAndSfovno は呼ばれるが updateSFovViewModalOpen は呼ばれない
		await waitFor(() => {
			expect(setMfovnoAndSfovno).toBeCalled();
			expect(updateSFovViewModalOpen).not.toBeCalled();
		});
	});

	test("isListDrawerOpenがfalseの場合、Boxのleftに 3% が設定される", async () => {
		// Arrange: リストドロワーが閉じている状態
		useSFovSpy.mockReturnValue(useSFovSpyDefault);
		useListDrawerInfoSpy.mockReturnValue(useListDrawerInfoSpyDefault);

		// Act: コンポーネントをレンダリング
		render(<SFovViewOpenModal />);

		// Assert: Boxのleftが "3%" であること
		const button = screen.getByRole("button", { name: "Go To Position" });
		const box = button.parentElement;
		expect(box).not.toBeNull();
		const style = window.getComputedStyle(box as HTMLElement);
		expect(style.position).toBe("absolute");
		expect(style.top).toBe("8px");
		expect(style.bottom).toBe("");
		expect(style.left).toBe("3%");
	});

	test("isListDrawerOpenがtrueの場合、Boxのleftにリストと重ならないように値が設定される", async () => {
		// Arrange: リストドロワーが開いている状態
		useSFovSpy.mockReturnValue(useSFovSpyDefault);
		useListDrawerInfoSpy.mockReturnValue({
			...useListDrawerInfoSpyDefault,
			isListDrawerOpen: true,
		});

		// Act: コンポーネントをレンダリング
		render(<SFovViewOpenModal />);

		// Assert: Boxのleftが "listDrawerWidth + BUTTON_LEFT_MARGIN" のピクセル値であること
		const button = screen.getByRole("button", { name: "Go To Position" });
		const box = button.parentElement;
		expect(box).not.toBeNull();
		const expectedLeft = `${useListDrawerInfoSpyDefault.listDrawerWidth + BUTTON_LEFT_MARGIN}px`;
		const style = window.getComputedStyle(box as HTMLElement);
		expect(style.position).toBe("absolute");
		expect(style.top).toBe("8px");
		expect(style.bottom).toBe("");
		expect(style.left).toBe(expectedLeft);
	});

	test("notFoundSFov=trueの場合、SFOV_NOT_FOUND_MESSAGEが表示される", async () => {
		// Arrange: notFoundSFovがtrueの状態でダイアログを開く
		useSFovSpy.mockReturnValue({
			...useSFovSpyDefault,
			notFoundSFov: true,
		});
		useListDrawerInfoSpy.mockReturnValue(useListDrawerInfoSpyDefault);
		render(<SFovViewOpenModal />);

		const user = userEvent.setup();
		const button = screen.getByRole("button", { name: "Go To Position" });
		await user.click(button);

		// Assert: メッセージ要素が存在し、可視状態はvisible
		const messageEl = screen.getByText(SFOV_NOT_FOUND_MESSAGE);
		const style = window.getComputedStyle(messageEl as HTMLElement);
		expect(style.visibility).toBe("visible");
	});

	test("notFoundSFov=falseの場合、SFOV_NOT_FOUND_MESSAGEは非表示", async () => {
		// Arrange: notFoundSFovがfalseのままダイアログを開く
		useSFovSpy.mockReturnValue(useSFovSpyDefault);
		useListDrawerInfoSpy.mockReturnValue(useListDrawerInfoSpyDefault);
		render(<SFovViewOpenModal />);

		const user = userEvent.setup();
		const button = screen.getByRole("button", { name: "Go To Position" });
		await user.click(button);

		// Assert: メッセージ要素は存在するが可視状態はhidden
		const messageEl = screen.getByText(SFOV_NOT_FOUND_MESSAGE);
		const style = window.getComputedStyle(messageEl as HTMLElement);
		expect(style.visibility).toBe("hidden");
	});

	test("Go To Positionボタンクリック時、ダイアログが開く", async () => {
		// Arrange: 初期状態
		useSFovSpy.mockReturnValue(useSFovSpyDefault);
		useListDrawerInfoSpy.mockReturnValue(useListDrawerInfoSpyDefault);
		render(<SFovViewOpenModal />);

		// Act: Go To Positionボタンをクリック
		const user = userEvent.setup();
		const openButton = screen.getByRole("button", { name: "Go To Position" });
		// Assert: クリック前はダイアログが存在しない
		expect(screen.queryByRole("dialog")).toBeNull();
		expect(TitleBarWithCloseButtonSpy).not.toHaveBeenCalled();
		await user.click(openButton);

		// Assert: ダイアログが開いてタイトルバーが表示される
		const TitleBarWithCloseButtonSpyParam = {
			title: "Go To Position",
		};
		expect(TitleBarWithCloseButtonSpy).toBeCalledWith(
			expect.objectContaining(TitleBarWithCloseButtonSpyParam),
			{},
		);
		expect(chipXYSettingSpy).toHaveBeenCalled();
		expect(sFovXYSettingSpy).toHaveBeenCalled();
	});

	test("TitleBarWithCloseButtonのClickEventが呼ばれた場合", async () => {
		// Arrange: ダイアログを開いた状態
		useSFovSpy.mockReturnValue(useSFovSpyDefault);
		useListDrawerInfoSpy.mockReturnValue(useListDrawerInfoSpyDefault);
		render(<SFovViewOpenModal />);

		const user = userEvent.setup();
		const openButton = screen.getByRole("button", { name: "Go To Position" });
		await user.click(openButton);

		// Assert: ダイアログが開いていてタイトルバーが表示される
		const TitleBarWithCloseButtonSpyParam = {
			title: "Go To Position",
		};
		expect(TitleBarWithCloseButtonSpy).toBeCalledWith(
			expect.objectContaining(TitleBarWithCloseButtonSpyParam),
			{},
		);

		// Act: モックした TitleBarWithCloseButton の onClick ハンドラを直接呼ぶ
		const onClickEvent =
			TitleBarWithCloseButtonSpy.mock.calls[0][0].onClickEvent;
		onClickEvent();

		// Assert: ダイアログが閉じてGoボタンが表示されない
		await waitFor(() => {
			expect(screen.queryByRole("button", { name: "Go" })).toBeNull();
		});
	});
});
