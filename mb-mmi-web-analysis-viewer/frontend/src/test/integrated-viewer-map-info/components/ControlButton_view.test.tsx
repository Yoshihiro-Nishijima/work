import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import { getTestRunURL } from "~/config";
import type { DefectRecord } from "~/features/defect-list/types";

import { ControlButton } from "~/features/integrated-viewer-map-info/components/ControlButton";
import * as useSFovViewModal from "~/features/integrated-viewer-sfov-view/hooks/useSFovViewModal";
import * as useResultName from "~/features/misc/hooks/useResultName";
import * as useSelectedDefect from "~/features/misc/hooks/useSelectedDefect";
import * as useFovList from "~/features/s-fov-list/hooks/useFovList";
import type { Fov } from "~/features/s-fov-list/types";

const useResultNameSpy = vi.spyOn(useResultName, "useResultName");
const resultName = "resultName";
const useResultNameSpyDefault = {
	resultName,
	toolData: "toolData",
	setResultName: vi.fn(),
};
useResultNameSpy.mockReturnValue(useResultNameSpyDefault);

const useSFovViewModalSpy = vi.spyOn(useSFovViewModal, "useSFovViewModal");
const updateSFovViewModalOpen = vi.fn();
const useSFovViewModalSpyDefault = {
	isSFovViewModalOpen: false,
	updateSFovViewModalOpen,
};
useSFovViewModalSpy.mockReturnValue(useSFovViewModalSpyDefault);

const useFovListSpy = vi.spyOn(useFovList, "useFovList");
const selectedFov: Fov = {
	imageid: 1,
	mfovno: 1,
	sfovno: 2,
	areano: 1,
	seqno: 1,
	indexX: -1,
	indexY: 2,
	coordX: 3140214,
	coordY: 7698036,
	defectNum: 5,
};
const useFovListSpyDefault = {
	total: 0,
	fovList: [],
	pagination: { page: 1, pageSize: 10000 },
	selectedFov,
	selectedFovListForTraining: [],
	getFovByFovNo: vi.fn(),
};

const useSelectedDefectSpy = vi.spyOn(useSelectedDefect, "useSelectedDefect");
const selectedDefect: DefectRecord = {
	defectId: 1,
	topLeftX: 2470,
	topLeftY: 4156,
	bottomRightX: 2490,
	bottomRightY: 4239,
	abnormality: 8.482,
	defectClass: 0,
	gray: 211,
	grayDiff: 67,
	width: 42,
	height: 168,
	layers: [1, 2, 3],
	caughtBy: 1,
	src: "/api/capture-rate-calculator/clipping-defects-row/0.png",
	coordX: 3224245.68,
	coordY: 7635724.1,
	chipX: 10,
	chipY: 11,
	mFOVno: 3,
	sFOVno: 4,
	defectNo: 1,
	area: 1,
};
const useSelectedDefectSpyDefault = {
	selectedDefect,
	setSelectedDefect: vi.fn(),
};

describe("ControlButton Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();

		useFovListSpy.mockReset();
		useSelectedDefectSpy.mockReset();
	});

	test("selectedFovが設定されている場合は両ボタンが活性", async () => {
		// Arrange: selectedFov を設定、selectedDefect は undefined
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useSelectedDefectSpy.mockReturnValue({
			...useSelectedDefectSpyDefault,
			selectedDefect: undefined,
		});

		// Act: コンポーネントを描画
		render(<ControlButton />);

		// Assert: 両ボタンが活性
		const sfovButton = screen.getByRole("button", { name: "sFOV View" });
		const testRunButton = screen.getByRole("button", { name: "Test Run" });
		expect((sfovButton as HTMLButtonElement).disabled).toBe(false);
		expect((testRunButton as HTMLButtonElement).disabled).toBe(false);
	});

	test("selectedDefectが設定されている場合は両ボタンが活性", async () => {
		// Arrange: selectedDefect を設定、selectedFov は undefined
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectSpyDefault);
		useFovListSpy.mockReturnValue({
			...useFovListSpyDefault,
			selectedFov: undefined,
		});

		// Act: コンポーネントを描画
		render(<ControlButton />);

		// Assert: 両ボタンが活性
		const sfovButton = screen.getByRole("button", { name: "sFOV View" });
		const testRunButton = screen.getByRole("button", { name: "Test Run" });
		expect((sfovButton as HTMLButtonElement).disabled).toBe(false);
		expect((testRunButton as HTMLButtonElement).disabled).toBe(false);
	});

	test("selectedFovとselectedDefectがどちらもundefinedの場合は両ボタンが非活性", async () => {
		// Arrange: 両方 undefined を設定
		useFovListSpy.mockReturnValue({
			...useFovListSpyDefault,
			selectedFov: undefined,
		});
		useSelectedDefectSpy.mockReturnValue({
			...useSelectedDefectSpyDefault,
			selectedDefect: undefined,
		});

		// Act: コンポーネントを描画
		render(<ControlButton />);

		// Assert: 両ボタンが非活性
		const sfovButton = screen.getByRole("button", { name: "sFOV View" });
		const testRunButton = screen.getByRole("button", { name: "Test Run" });
		expect((sfovButton as HTMLButtonElement).disabled).toBe(true);
		expect((testRunButton as HTMLButtonElement).disabled).toBe(true);
	});

	test("sFOV Viewボタンクリック時", async () => {
		// Arrange: 有効状態で描画可能なデータを設定
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectSpyDefault);
		render(<ControlButton />);

		// Act: sFOV View ボタンをクリック
		// window.openモック化し呼ばれないことを副次的に確認
		window.open = vi.fn();
		const user = userEvent.setup();
		const sfovButton = screen.getByRole("button", { name: "sFOV View" });
		await user.click(sfovButton);

		// Assert: モーダルオープン関数が true で呼ばれる
		expect(updateSFovViewModalOpen).toBeCalledWith(true);
	});

	test("Test Runボタンクリック時、selectedFovもselectedDefectも存在する場合", async () => {
		// Arrange: selectedFov の mfovno/sfovno が非0
		useFovListSpy.mockReturnValue(useFovListSpyDefault);
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectSpyDefault);
		render(<ControlButton />);

		// Act: Test Run ボタンをクリック
		// window.openモック化
		window.open = vi.fn();
		const user = userEvent.setup();
		const testRunButton = screen.getByRole("button", { name: "Test Run" });
		await user.click(testRunButton);

		// Assert: window.open 呼出確認
		expect(window.open).toBeCalledTimes(1);
		expect(window.open).toBeCalledWith(
			getTestRunURL(resultName, selectedFov.mfovno, selectedFov.sfovno),
			"Test Run",
		);
	});

	test("Test Runボタンクリック時、selectedFovのみundefinedの場合", async () => {
		// Arrange: selectedFov を undefined、selectedDefect の値を使用
		useFovListSpy.mockReturnValue({
			...useFovListSpyDefault,
			selectedFov: undefined,
		});
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectSpyDefault);
		render(<ControlButton />);

		// Act: Test Run ボタンをクリック
		// window.openモック化
		window.open = vi.fn();
		const user = userEvent.setup();
		expect(screen.getByText("Test Run")).not.toBeNull();
		await user.click(screen.getByText("Test Run"));

		// Assert: window.open 呼出確認
		expect(window.open).toBeCalledTimes(1);
		expect(window.open).toBeCalledWith(
			getTestRunURL(resultName, selectedDefect.mFOVno, selectedDefect.sFOVno),
			"Test Run",
		);
	});

	test("Test Runボタンクリック時、mfovnoが0の場合 window.open未呼出確認", async () => {
		// Arrange: mfovno のみ 0
		const selectedFov: Fov = {
			imageid: 1,
			mfovno: 0,
			sfovno: 1,
			areano: 1,
			seqno: 1,
			indexX: -1,
			indexY: 2,
			coordX: 3140214,
			coordY: 7698036,
			defectNum: 5,
		};
		useFovListSpy.mockReturnValue({
			...useFovListSpyDefault,
			selectedFov,
		});
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectSpyDefault);
		render(<ControlButton />);

		// Act: Test Run ボタンをクリック
		// window.openモック化
		window.open = vi.fn();
		const user = userEvent.setup();
		const testRunButton = screen.getByRole("button", { name: "Test Run" });
		await user.click(testRunButton);

		// Assert: window.open 未呼出
		expect(window.open).not.toBeCalled();
	});

	test("Test Runボタンクリック時、sfovnoが0の場合 window.open未呼出確認", async () => {
		// Arrange: sfovno のみ 0
		const selectedFov: Fov = {
			imageid: 1,
			mfovno: 1,
			sfovno: 0,
			areano: 1,
			seqno: 1,
			indexX: -1,
			indexY: 2,
			coordX: 3140214,
			coordY: 7698036,
			defectNum: 5,
		};
		useFovListSpy.mockReturnValue({
			...useFovListSpyDefault,
			selectedFov,
		});
		useSelectedDefectSpy.mockReturnValue(useSelectedDefectSpyDefault);
		render(<ControlButton />);

		// Act: Test Run ボタンをクリック
		// window.openモック化
		window.open = vi.fn();
		const user = userEvent.setup();
		const testRunButton = screen.getByRole("button", { name: "Test Run" });
		await user.click(testRunButton);

		// Assert: window.open 未呼出
		expect(window.open).not.toBeCalled();
	});
});