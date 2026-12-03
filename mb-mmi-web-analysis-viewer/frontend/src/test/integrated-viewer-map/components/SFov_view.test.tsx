import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { SFov } from "~/features/integrated-viewer-map/components/SFov";
import * as useMapInfo from "~/features/integrated-viewer-map/hooks/useMapInfo";

import * as SFovBorder from "~/features/integrated-viewer-map/components/SFovBorder";
import * as SFovThumbnail from "~/features/integrated-viewer-map/components/SFovThumbnail";
import * as SelectedSFov from "~/features/integrated-viewer-map/components/SelectedSFov";

// ----- @pixi/react の軽量モック: Container を DOM で安全なラッパーに置換
vi.mock("@pixi/react", async () => {
	const actual =
		await vi.importActual<typeof import("@pixi/react")>("@pixi/react");
	return {
		...actual,
		Container: ({ children }: { children?: unknown }) => (
			<div data-testid="pixi-container">{children as JSX.Element}</div>
		),
	};
});

const isSFovThumbnailDisplayLevelSpy = vi.spyOn(
	useMapInfo,
	"isSFovThumbnailDisplayLevel",
);

const SFovThumbnailSpy = vi.spyOn(SFovThumbnail, "SFovThumbnail");
SFovThumbnailSpy.mockReturnValue(<div>SFovThumbnail</div>);
const SFovBorderSpy = vi.spyOn(SFovBorder, "SFovBorder");
SFovBorderSpy.mockReturnValue(<div>SFovBorder</div>);
const SelectedSFovSpy = vi.spyOn(SelectedSFov, "SelectedSFov");
SelectedSFovSpy.mockReturnValue(<div>SelectedSFov</div>);

describe("SFov Render確認", () => {
	afterEach(() => {
		vi.clearAllMocks();
		isSFovThumbnailDisplayLevelSpy.mockReset();
		cleanup();
	});

	test("isSFovThumbnailDisplayLevelがfalseの場合は空表示", () => {
		isSFovThumbnailDisplayLevelSpy.mockReturnValue(false);
		const { queryByText, queryByTestId } = render(<SFov />);

		expect(queryByTestId("pixi-container")).toBeNull();
		expect(queryByText("SFovThumbnail")).toBeNull();
		expect(queryByText("SFovBorder")).toBeNull();
		expect(queryByText("SelectedSFov")).toBeNull();
	});

	test("isSFovThumbnailDisplayLevelがtrueの場合は表示される", () => {
		isSFovThumbnailDisplayLevelSpy.mockReturnValue(true);
		const { queryByText, queryByTestId } = render(<SFov />);

		expect(queryByTestId("pixi-container")).not.toBeNull();
		expect(queryByText("SFovThumbnail")).not.toBeNull();
		expect(queryByText("SFovBorder")).not.toBeNull();
		expect(queryByText("SelectedSFov")).not.toBeNull();
	});
});
