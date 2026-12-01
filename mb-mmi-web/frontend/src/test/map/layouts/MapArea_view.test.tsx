import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Point } from "pixi.js";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as Spacing from "~/components/elements/Spacing";
import * as MapComponents from "~/features/map/components";
import * as useMapAreaSize from "~/features/map/hooks/useMapAreaSize";

vi.mock("@mui/icons-material/ExpandMore", () => ({
	default: () =>
		require("react").createElement("span", {
			"data-testid": "ExpandMoreIcon",
		}),
}));

import { MapArea } from "~/features/map/layouts/MapArea";

const useMapAreaSizeSpy = vi.spyOn(useMapAreaSize, "useMapAreaSize");
const calcAndSetMapAreaHeight = vi.fn();
const mapAreaWidth = 245;
const mapAreaHeight = 245;
useMapAreaSizeSpy.mockReturnValue({
	mapAreaWidth,
	mapAreaHeight,
	setMapAreaWidth: vi.fn(),
	setMapAreaHeight: vi.fn(),
	calcAndSetMapAreaHeight,
});

const mockChipPosition = new Point(1, 1);

vi.mock(
	"~/features/misc/hooks/useMapSelectionStatus",
	(): { useSelectedChipValue: unknown } => ({
		useSelectedChipValue: () => mockChipPosition,
	}),
);
// MapArea.tsxのローカル定数
const summaryHeight = "24px";

const ChipMapSpy = vi.spyOn(MapComponents, "ChipMap");
ChipMapSpy.mockReturnValue(<div>ChipMap</div>);
const MFovMapSpy = vi.spyOn(MapComponents, "MFovMap");
MFovMapSpy.mockReturnValue(<div>MFovMap</div>);
const SFovMapSpy = vi.spyOn(MapComponents, "SFovMap");
SFovMapSpy.mockReturnValue(<div>SFovMap</div>);
const WaferMapSpy = vi.spyOn(MapComponents, "WaferMap");
WaferMapSpy.mockReturnValue(<div>WaferMap</div>);
const SpacingSpy = vi.spyOn(Spacing, "Spacing");
SpacingSpy.mockReturnValue(<div>Spacing</div>);

const verifyInitialRender = (
	queryByText: (text: string) => HTMLElement | null,
	getByRole: (role: string, options?: { name: RegExp }) => HTMLElement,
) => {
	// 描画確認
	expect(
		queryByText(`Chip:${mockChipPosition.x}, ${mockChipPosition.y}`),
	).not.toBeNull();
	expect(queryByText("Spacing")).not.toBeNull();
	const expandMoreIcons = screen.getAllByTestId("ExpandMoreIcon");
	expect(expandMoreIcons).toHaveLength(4);

	// 各コンポーネントが正しいpropsで呼び出されていることを確認
	expect(WaferMapSpy).toBeCalledWith({ mapAreaWidth, mapAreaHeight }, {});
	expect(ChipMapSpy).toBeCalledWith({ mapAreaWidth, mapAreaHeight }, {});
	expect(MFovMapSpy).toBeCalledWith({ mapAreaWidth, mapAreaHeight }, {});
	expect(SFovMapSpy).toBeCalledWith({ mapAreaWidth, mapAreaHeight }, {});

	// AccordionSummaryのminHeightとmaxHeightの検証
	const waferMapHeader = getByRole("button", { name: /Wafer Map/i });
	const chipMapHeader = getByRole("button", { name: /Chip Map/i });
	const mFovMapHeader = getByRole("button", { name: /mFOV Map/i });
	const sFovMapHeader = getByRole("button", { name: /sFOV Map/i });
	expect(window.getComputedStyle(waferMapHeader).minHeight).toBe(summaryHeight);
	expect(window.getComputedStyle(waferMapHeader).maxHeight).toBe(summaryHeight);
	expect(window.getComputedStyle(chipMapHeader).minHeight).toBe(summaryHeight);
	expect(window.getComputedStyle(chipMapHeader).maxHeight).toBe(summaryHeight);
	expect(window.getComputedStyle(mFovMapHeader).minHeight).toBe(summaryHeight);
	expect(window.getComputedStyle(mFovMapHeader).maxHeight).toBe(summaryHeight);
	expect(window.getComputedStyle(sFovMapHeader).minHeight).toBe(summaryHeight);
	expect(window.getComputedStyle(sFovMapHeader).maxHeight).toBe(summaryHeight);
};

describe("MapArea Render確認(ResultViewer画面)", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("handleWaferMapAccordionChangeを動作させた場合", async () => {
		const user = userEvent.setup();
		const { getByRole, queryByText } = render(<MapArea />);

		verifyInitialRender(queryByText, getByRole);

		const waferMapHeader = getByRole("button", {
			name: /Wafer Map/i,
		});
		const sFovMapHeader = getByRole("button", { name: /sFOV Map/i });

		// 初期状態：両方とも開いている
		expect(waferMapHeader.getAttribute("aria-expanded")).toBe("true");
		expect(sFovMapHeader.getAttribute("aria-expanded")).toBe("true");
		expect(calcAndSetMapAreaHeight).toHaveBeenLastCalledWith(0, 96, 4);

		// WaferMapをクリック
		await user.click(waferMapHeader);

		// WaferMapが閉じ、sFovMapは開いたまま
		expect(waferMapHeader.getAttribute("aria-expanded")).toBe("false");
		expect(sFovMapHeader.getAttribute("aria-expanded")).toBe("true");
		expect(calcAndSetMapAreaHeight).toHaveBeenLastCalledWith(0, 96, 3);
	});

	test("handleSFovMapAccordionChangeを動作させた場合", async () => {
		const user = userEvent.setup();
		const { getByRole, queryByText } = render(<MapArea />);

		verifyInitialRender(queryByText, getByRole);

		const waferMapHeader = getByRole("button", {
			name: /Wafer Map/i,
		});
		const sFovMapHeader = getByRole("button", { name: /sFOV Map/i });

		// 初期状態：両方とも開いている
		expect(waferMapHeader.getAttribute("aria-expanded")).toBe("true");
		expect(sFovMapHeader.getAttribute("aria-expanded")).toBe("true");
		expect(calcAndSetMapAreaHeight).toHaveBeenLastCalledWith(0, 96, 4);

		// sFovMapをクリック
		await user.click(sFovMapHeader);

		// sFovMapが閉じ、WaferMapは開いたまま
		expect(waferMapHeader.getAttribute("aria-expanded")).toBe("true");
		expect(sFovMapHeader.getAttribute("aria-expanded")).toBe("false");
		expect(calcAndSetMapAreaHeight).toHaveBeenLastCalledWith(0, 96, 3);
	});
});
