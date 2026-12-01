import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

import * as DisplaySetting from "~/features/display-setting/layouts/DisplaySetting";
import { Configuration } from "~/features/misc/layouts/Configuration";
import * as UploadSettings from "~/features/upload-config/layouts/UploadConfig";

const UploadSettingsSpy = vi.spyOn(UploadSettings, "UploadSettings");
UploadSettingsSpy.mockReturnValue(<div>UploadSettings</div>);

const DisplaySettingSpy = vi.spyOn(DisplaySetting, "DisplaySetting");
DisplaySettingSpy.mockReturnValue(<div>DisplaySetting</div>);

describe("Configuration Render確認", () => {
	afterEach(() => {
		cleanup();
		vi.clearAllMocks();
	});

	test("Configuration 描画確認", () => {
		const { queryByText } = render(<Configuration />);

		expect(queryByText("UploadSettings")).not.toBeNull();
		expect(queryByText("DisplaySetting")).not.toBeNull();
	});
});
