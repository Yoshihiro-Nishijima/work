import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { TestRunSFovImage } from "~/features/s-fov-image/layouts/TestRunSFovImage";

import * as useMfovnoForSEMImage from "~/features/map/hooks/useMfovnoForSEMImage";
import * as useSfovnoForSEMImage from "~/features/map/hooks/useSfovnoForSEMImage";
import * as useReTestRun from "~/features/recipe/hooks/useReTestRun";
import * as useTestRunState from "~/features/recipe/hooks/useTestRunState";
import type { modeFov } from "~/features/recipe/types";
import * as SFovView from "~/features/s-fov-image/components/SFovView";
import * as TestRunMenu from "~/features/s-fov-image/components/TestRunMenu";
import * as TestRunSFovMap from "~/features/s-fov-image/components/TestRunSFovMap";

const useMfovnoForSEMImageSpy = vi.spyOn(
	useMfovnoForSEMImage,
	"useMfovnoForSEMImage",
);
useMfovnoForSEMImageSpy.mockReturnValue({
	mfovnoForSEMImage: 1,
	setMfovnoForSEMImage: vi.fn(),
});
const useSfovnoForSEMImageSpy = vi.spyOn(
	useSfovnoForSEMImage,
	"useSfovnoForSEMImage",
);
useSfovnoForSEMImageSpy.mockReturnValue({
	sfovnoForSEMImage: 2,
	setSfovnoForSEMImage: vi.fn(),
	initSFovViewSEMImageInfo: vi.fn(),
});
const useReTestRunSpy = vi.spyOn(useReTestRun, "useReTestRun");
useReTestRunSpy.mockReturnValue({
	testRunProcessedCount: 4,
	isTestRunning: false,
	isSuccess: false,
	doReTestRun: vi.fn(),
});
const useTestRunStateSpy = vi.spyOn(useTestRunState, "useTestRunState");
const sFov: modeFov = {
	imageNo: 0,
	mfovNo: 1,
	sfovNo: 2,
	areaNo: 0,
	chipX: 0,
	chipY: 0,
	sfovX: 0,
	sfovY: 0,
	seqNo: 0,
	pixelSize: 0,
	scanMode: "",
	frame: 0,
};
useTestRunStateSpy.mockReturnValue({
	testRunId: "3",
	sFov,
});

const SFovViewSpy = vi.spyOn(SFovView, "SFovView");
SFovViewSpy.mockImplementation(
	({ mfovno, sfovno, testRunId, testRunProcessedCount }) => {
		return (
			<div
				data-testid="sfov-view-mock"
				data-mfovno={mfovno}
				data-sfovno={sfovno}
				data-testrun-id={testRunId}
				data-testrun-processed-count={testRunProcessedCount}
			>
				SFovView
			</div>
		);
	},
);
const TestRunMenuSpy = vi.spyOn(TestRunMenu, "TestRunMenu");
TestRunMenuSpy.mockReturnValue(
	<div data-testid="testrun-menu-mock">TestRunMenu</div>,
);
const TestRunSFovMapSpy = vi.spyOn(TestRunSFovMap, "TestRunSFovMap");
TestRunSFovMapSpy.mockReturnValue(
	<div data-testid="testrun-sfov-map-mock">TestRunSFovMap</div>,
);

describe("TestRunSFovImage Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("sFovがある場合、SFovViewにsFovの値が渡される", () => {
		// Arrange: フックの戻り値はトップレベルで設定済み
		const expectedMfovno = 1;
		const expectedSfovno = 2;
		const expectedTestRunId = "3";
		const expectedTestRunProcessedCount = 4;

		// Act: コンポーネントを描画
		render(<TestRunSFovImage />);

		// Assert: 各フックが呼ばれる
		expect(useReTestRunSpy).toHaveBeenCalledTimes(1);
		expect(useTestRunStateSpy).toHaveBeenCalledTimes(1);

		// Assert: TitleBarのタイトルが正しく表示される
		const titleBar = screen.getByText("s FOV Image");
		expect(titleBar).toBeDefined();

		// Assert: TestRunMenuが描画される
		const menu = screen.getByTestId("testrun-menu-mock");
		expect(menu).toBeDefined();
		expect(menu.textContent).toBe("TestRunMenu");
		expect(TestRunMenuSpy).toHaveBeenCalledTimes(1);

		// Assert: SFovViewが描画される
		const sfovView = screen.getByTestId("sfov-view-mock");
		expect(sfovView).toBeDefined();
		expect(sfovView.textContent).toBe("SFovView");
		expect(SFovViewSpy).toHaveBeenCalledTimes(1);

		// Assert: SFovViewに正しいpropsが渡される
		expect(sfovView.dataset.mfovno).toBe(String(expectedMfovno));
		expect(sfovView.dataset.sfovno).toBe(String(expectedSfovno));
		expect(sfovView.dataset.testrunId).toBe(expectedTestRunId);
		expect(sfovView.dataset.testrunProcessedCount).toBe(
			String(expectedTestRunProcessedCount),
		);

		// Assert: TestRunSFovMapが描画される
		const map = screen.getByTestId("testrun-sfov-map-mock");
		expect(map).toBeDefined();
		expect(map.textContent).toBe("TestRunSFovMap");
		expect(TestRunSFovMapSpy).toHaveBeenCalledTimes(1);

		// Assert: Mapコンテナのスタイルを検証
		const mapContainer = map.parentElement;
		expect(mapContainer).toBeDefined();
		if (mapContainer) {
			expect(mapContainer.style.position).toBe("absolute");
			expect(mapContainer.style.right).toBe("30px");
			expect(mapContainer.style.bottom).toBe("25px");
			expect(mapContainer.style.zIndex).toBe("20");
		}
	});

	test("sFovがない場合、SFovViewにundefined が渡される", () => {
		const expectedTestRunId = "test-id";
		const expectedTestRunProcessedCount = 4;

		// Arrange: sFovをundefinedに設定
		useTestRunStateSpy.mockReturnValue({
			testRunId: expectedTestRunId,
			sFov: undefined,
		});

		// Act: コンポーネントを描画
		render(<TestRunSFovImage />);

		// Assert: 各フックが呼ばれる
		expect(useReTestRunSpy).toHaveBeenCalledTimes(1);
		expect(useTestRunStateSpy).toHaveBeenCalledTimes(1);

		// Assert: TitleBarのタイトルが正しく表示される
		const titleBar = screen.getByText("s FOV Image");
		expect(titleBar).toBeDefined();

		// Assert: TestRunMenuが描画される
		const menu = screen.getByTestId("testrun-menu-mock");
		expect(menu).toBeDefined();
		expect(menu.textContent).toBe("TestRunMenu");
		expect(TestRunMenuSpy).toHaveBeenCalledTimes(1);

		// Assert: SFovViewが描画される
		const sfovView = screen.getByTestId("sfov-view-mock");
		expect(sfovView).toBeDefined();
		expect(sfovView.textContent).toBe("SFovView");
		expect(SFovViewSpy).toHaveBeenCalledTimes(1);

		// Assert: SFovViewに渡されたpropsを検証（undefinedが渡される）
		expect(sfovView.dataset.mfovno).toBeUndefined();
		expect(sfovView.dataset.sfovno).toBeUndefined();
		expect(sfovView.dataset.testrunId).toBe(expectedTestRunId);
		expect(sfovView.dataset.testrunProcessedCount).toBe(
			String(expectedTestRunProcessedCount),
		);

		// Assert: TestRunSFovMapが描画される
		const map = screen.getByTestId("testrun-sfov-map-mock");
		expect(map).toBeDefined();
		expect(map.textContent).toBe("TestRunSFovMap");
		expect(TestRunSFovMapSpy).toHaveBeenCalledTimes(1);

		// Assert: Mapコンテナのスタイルを検証
		const mapContainer = map.parentElement;
		expect(mapContainer).toBeDefined();
		if (mapContainer) {
			expect(mapContainer.style.position).toBe("absolute");
			expect(mapContainer.style.right).toBe("30px");
			expect(mapContainer.style.bottom).toBe("25px");
			expect(mapContainer.style.zIndex).toBe("20");
		}
	});
});
