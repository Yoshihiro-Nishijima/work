import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as TitleBar from "~/components/elements/TitleBar";
import * as ChipMap from "~/features/map/components";
import * as MFovMap from "~/features/map/components";
import * as SFovMap from "~/features/map/components";
import * as useMapAreaSize from "~/features/map/hooks/useMapAreaSize";
import { SFovViewMap } from "~/features/map/layouts/SFovViewMap";

vi.mock("@mui/icons-material/ExpandMore", () => ({
	default: () =>
		require("react").createElement("span", {
			"data-testid": "ExpandMoreIcon",
		}),
}));

const useMapAreaSizeSpy = vi.spyOn(useMapAreaSize, "useMapAreaSize");
const setMapAreaWidth = vi.fn();
const calcAndSetMapAreaHeight = vi.fn();

const mapAreaWidth = 245;
const mapAreaHeight = 245;

// MapArea.tsxのローカル定数
const summaryHeight = 24;
const sFovViewMapAreaWidth = 200;

useMapAreaSizeSpy.mockReturnValue({
	mapAreaWidth,
	mapAreaHeight,
	setMapAreaWidth,
	setMapAreaHeight: vi.fn(),
	calcAndSetMapAreaHeight,
});

const chipMapSpy = vi.spyOn(ChipMap, "ChipMap");
chipMapSpy.mockReturnValue(<div>ChipMap</div>);
const mfovMapSpy = vi.spyOn(MFovMap, "MFovMap");
mfovMapSpy.mockReturnValue(<div>MFovMap</div>);
const sfovMapSpy = vi.spyOn(SFovMap, "SFovMap");
sfovMapSpy.mockReturnValue(<div>SFovMap</div>);
const titleBarSpy = vi.spyOn(TitleBar, "TitleBar");
titleBarSpy.mockReturnValue(<div>TitleBar</div>);

describe("Map Render確認(sFOV View画面)", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("handleSFovMapAccordionChangeを動作させた場合", async () => {
		const { getByRole } = render(<SFovViewMap />);

		// 描画確認
		expect(titleBarSpy).toBeCalledWith(
			{ title: "mFOV Map", sx: { height: summaryHeight } },
			{},
		);
		const chipMapHeader = getByRole("button", { name: /Chip Map/i });
		const sFovMapHeader = getByRole("button", { name: /sFOV Map/i });
		expect(window.getComputedStyle(chipMapHeader).minHeight).toBe(
			`${summaryHeight}px`,
		);
		expect(window.getComputedStyle(chipMapHeader).maxHeight).toBe(
			`${summaryHeight}px`,
		);
		expect(window.getComputedStyle(sFovMapHeader).minHeight).toBe(
			`${summaryHeight}px`,
		);
		expect(window.getComputedStyle(sFovMapHeader).maxHeight).toBe(
			`${summaryHeight}px`,
		);

		expect(setMapAreaWidth).toBeCalled();
		expect(chipMapSpy).toBeCalledWith({ mapAreaWidth, mapAreaHeight }, {});
		expect(mfovMapSpy).toBeCalledWith({ mapAreaWidth, mapAreaHeight }, {});
		expect(sfovMapSpy).toBeCalledWith({ mapAreaWidth, mapAreaHeight }, {});

		const expandButtons = screen.getAllByTestId("ExpandMoreIcon");
		await userEvent.click(expandButtons[1]);
		expect(calcAndSetMapAreaHeight).toBeCalledWith(0, 72, 2);
	});

	test("mapAreaWidth !== sFovViewMapAreaWidthの場合", () => {
		// Arrange: mapAreaWidthが200でない場合
		const mockSetMapAreaWidth = vi.fn();
		useMapAreaSizeSpy.mockReturnValue({
			mapAreaWidth: sFovViewMapAreaWidth + 10,
			mapAreaHeight,
			setMapAreaWidth: mockSetMapAreaWidth,
			setMapAreaHeight: vi.fn(),
			calcAndSetMapAreaHeight,
		});

		// Act
		render(<SFovViewMap />);

		// Assert: setMapAreaWidthが呼ばれる
		expect(mockSetMapAreaWidth).toBeCalledWith(sFovViewMapAreaWidth);
	});

	test("mapAreaWidth === sFovViewMapAreaWidthの場合", () => {
		// Arrange: mapAreaWidthが200の場合
		const mockSetMapAreaWidth = vi.fn();
		useMapAreaSizeSpy.mockReturnValue({
			mapAreaWidth: sFovViewMapAreaWidth,
			mapAreaHeight,
			setMapAreaWidth: mockSetMapAreaWidth,
			setMapAreaHeight: vi.fn(),
			calcAndSetMapAreaHeight,
		});

		// Act
		render(<SFovViewMap />);

		// Assert: setMapAreaWidthが呼ばれない
		expect(mockSetMapAreaWidth).not.toBeCalled();
	});
});
