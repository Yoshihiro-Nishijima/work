import { cleanup, render, screen } from "@testing-library/react";
import type React from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { BorderToggle } from "~/features/integrated-viewer-map/components/BorderToggle";
import * as MapViewToggle from "~/features/integrated-viewer-map/components/MapViewToggle";
import * as useMapInfo from "~/features/integrated-viewer-map/hooks/useMapInfo";
import { MAP_DRAW_SFOV_THUMBNAIL } from "~/features/integrated-viewer-map/hooks/useMapInfo";
import * as useSfovBorderDisplay from "~/features/integrated-viewer-map/hooks/useSfovBorderDisplay";

// BorderAll アイコンをモック
vi.mock("@mui/icons-material/BorderAll", () => ({
	default: () =>
		require("react").createElement("span", {
			"data-testid": "BorderAllIcon",
		}),
}));

const useSfovBorderDisplaySpy = vi.spyOn(
	useSfovBorderDisplay,
	"useSfovBorderDisplay",
);
const isSfovBorderDisplay = true;
const setIsSfovBorderDisplay = vi.fn();
useSfovBorderDisplaySpy.mockReturnValue({
	isSfovBorderDisplay,
	setIsSfovBorderDisplay,
});
const isSFovThumbnailDisplayLevelSpy = vi.spyOn(
	useMapInfo,
	"isSFovThumbnailDisplayLevel",
);

const tooltipDisabledText = `Magnification is too low. Active from more than x${MAP_DRAW_SFOV_THUMBNAIL}.`;

const MapViewToggleSpy = vi.spyOn(MapViewToggle, "MapViewToggle");
// MapViewToggle のモックは渡された toggleIcon をレンダーする実装に置き換える
MapViewToggleSpy.mockImplementation(
	(props: React.ComponentProps<typeof MapViewToggle.MapViewToggle>) => {
		return <div>{props.toggleIcon}</div>;
	},
);

const expectToggleIcon = (toggleIcon: JSX.Element) => {
	expect(screen.getByTestId("BorderAllIcon")).not.toBeNull();
	expect(toggleIcon.props).toStrictEqual({ sx: { mx: 0, p: 0 } });
};

const expectHandleChangeToggleEvent = (
	handler: (e: React.MouseEvent, val: string) => void,
) => {
	const e = new MouseEvent("click") as unknown as React.MouseEvent<
		HTMLButtonElement,
		MouseEvent
	>;
	handler(e, "");
	expect(setIsSfovBorderDisplay).toBeCalled();
	// setIsSfovBorderDisplay に 反転処理をする関数を渡していることを確認
	expect(setIsSfovBorderDisplay.mock.calls[0][0](true)).toBeFalsy();
	expect(setIsSfovBorderDisplay.mock.calls[0][0](false)).toBeTruthy();
};

describe("BorderToggleボタン Render確認", () => {
	afterEach(() => {
		vi.clearAllMocks();
		isSFovThumbnailDisplayLevelSpy.mockReset();
		cleanup();
	});

	test("BorderToggle 確認(sFovサムネイル表示レベル外)", () => {
		isSFovThumbnailDisplayLevelSpy.mockReturnValue(false);

		render(<BorderToggle />);

		const toolTip = screen.queryByLabelText(tooltipDisabledText);
		expect(toolTip).not.toBeNull();

		// MapViewToggleコンポーネントの指定プロパティ判定
		// Primitive
		expect(MapViewToggleSpy).toBeCalledWith(
			expect.objectContaining({
				title: "Border",
				isDisabled: true,
				isSelected: false,
				value: "Border",
			}),
			{},
		);
		// toggleIcon
		expectToggleIcon(MapViewToggleSpy.mock.calls[0][0].toggleIcon);

		// handleChangeToggleEvent
		expectHandleChangeToggleEvent(
			MapViewToggleSpy.mock.calls[0][0].handleChangeToggleEvent,
		);
	});

	test("BorderToggle 確認(sFovサムネイル表示レベル)", () => {
		isSFovThumbnailDisplayLevelSpy.mockReturnValue(true);

		render(<BorderToggle />);

		const toolTip = screen.queryByLabelText(tooltipDisabledText);
		expect(toolTip).toBeNull();

		// MapViewToggleコンポーネントの指定プロパティ判定
		// Primitive
		expect(MapViewToggleSpy).toBeCalledWith(
			expect.objectContaining({
				title: "Border",
				isDisabled: false,
				isSelected: isSfovBorderDisplay,
				value: "Border",
			}),
			{},
		);
		// toggleIcon
		expectToggleIcon(MapViewToggleSpy.mock.calls[0][0].toggleIcon);

		// handleChangeToggleEvent
		expectHandleChangeToggleEvent(
			MapViewToggleSpy.mock.calls[0][0].handleChangeToggleEvent,
		);
	});
});
