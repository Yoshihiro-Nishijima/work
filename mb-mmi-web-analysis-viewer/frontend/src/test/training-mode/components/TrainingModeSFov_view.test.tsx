import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as SFovBorder from "~/features/integrated-viewer-map/components/SFovBorder";

import * as useMapInfo from "~/features/integrated-viewer-map/hooks/useMapInfo";
import { TrainingModeSFov } from "~/features/training-mode/components/TrainingModeSFov";
import * as TrainingModeSFovThumbnail from "~/features/training-mode/components/TrainingModeSFovThumbnail";
import * as TrainingModeSelectedSFov from "~/features/training-mode/components/TrainingModeSelectedSFov";

const isSFovThumbnailDisplayLevelSpy = vi.spyOn(
	useMapInfo,
	"isSFovThumbnailDisplayLevel",
);

const TrainingModeSFovThumbnailSpy = vi.spyOn(
	TrainingModeSFovThumbnail,
	"TrainingModeSFovThumbnail",
);
TrainingModeSFovThumbnailSpy.mockReturnValue(
	<div>TrainingModeSFovThumbnail</div>,
);
const SFovBorderSpy = vi.spyOn(SFovBorder, "SFovBorder");
SFovBorderSpy.mockReturnValue(<div>SFovBorder</div>);
const TrainingModeSelectedSFovSpy = vi.spyOn(
	TrainingModeSelectedSFov,
	"TrainingModeSelectedSFov",
);
TrainingModeSelectedSFovSpy.mockReturnValue(
	<div>TrainingModeSelectedSFov</div>,
);

describe("TrainingModeSFov", () => {
	afterEach(() => {
		vi.clearAllMocks();
		cleanup();

		isSFovThumbnailDisplayLevelSpy.mockReset();
	});

	test("isSFovThumbnailDisplayLevel が false のとき、子コンポーネントは呼ばれないこと", () => {
		// Arrange
		isSFovThumbnailDisplayLevelSpy.mockReturnValue(false);
		// Act
		render(<TrainingModeSFov />);
		// Assert
		expect(TrainingModeSFovThumbnailSpy).not.toBeCalled();
		expect(SFovBorderSpy).not.toBeCalled();
		expect(TrainingModeSelectedSFovSpy).not.toBeCalled();
	});

	test("isSFovThumbnailDisplayLevel が true のとき、子コンポーネントが呼ばれること", () => {
		// Arrange
		isSFovThumbnailDisplayLevelSpy.mockReturnValue(true);
		// Act
		render(<TrainingModeSFov />);
		// Assert
		expect(TrainingModeSFovThumbnailSpy).toBeCalled();
		expect(SFovBorderSpy).toBeCalled();
		expect(TrainingModeSelectedSFovSpy).toBeCalled();
	});
});
